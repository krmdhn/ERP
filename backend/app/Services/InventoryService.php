<?php

namespace App\Services;

use App\Models\Product;
use App\Models\StockAdjustment;
use App\Models\StockBalance;
use App\Models\StockMovement;
use App\Models\User;

/**
 * Handles all stock balance mutations.
 * Every method MUST run inside a DB::transaction() called by the caller.
 *
 * Harga modal — metode rata-rata bergerak (Moving Average):
 *   avg_baru = (stok_lama * avg_lama + masuk_pcs * modal_pcs)
 *              / (stok_lama + masuk_pcs)
 *   Jika stok_lama <= 0 atau avg_lama = 0, avg_baru = modal_pcs.
 *   Koreksi stok (adjustment) TIDAK mengubah avg_cost.
 */
class InventoryService
{
    public function increaseStock(
        int     $productId,
        float   $quantityBase,
        string  $referenceNumber,
        string  $referenceType,
        float   $quantity,
        int     $unitId,
        float   $conversionFactor,
        int     $createdBy,
        ?string $description  = null,
        ?string $unitCostPcs  = null,
        ?int    $supplierId   = null,
        string  $movementType = 'IN',
        string  $location     = 'gudang',
    ): void {
        $qtyBase = DecimalService::toQty($quantityBase);

        $balance = StockBalance::firstOrCreate(
            ['product_id' => $productId],
            ['quantity_base' => '0.0000', 'avg_cost' => '0.0000',
             'market_quantity_base' => '0.0000', 'market_avg_cost' => '0.0000'],
        );

        $newAvgCost = $balance->avg_cost;

        if ($unitCostPcs !== null) {
            $costPcs        = DecimalService::toMoney($unitCostPcs);
            $oldQty         = (string) $balance->quantity_base;
            $oldAvg         = (string) $balance->avg_cost;
            $oldQtyPositive = bccomp($oldQty, '0', DecimalService::QUANTITY_SCALE) > 0;
            $oldAvgPositive = bccomp($oldAvg, '0', 4) > 0;

            if ($oldQtyPositive && $oldAvgPositive) {
                $numerator   = bcadd(bcmul($oldQty, $oldAvg, 10), bcmul($qtyBase, $costPcs, 10), 10);
                $denominator = bcadd($oldQty, $qtyBase, DecimalService::QUANTITY_SCALE);
                $newAvgCost  = bcdiv($numerator, $denominator, 4);
            } else {
                $newAvgCost = $costPcs;
            }
        }

        $newBalance = bcadd((string) $balance->quantity_base, $qtyBase, DecimalService::QUANTITY_SCALE);
        $balance->quantity_base = $newBalance;
        $balance->avg_cost      = $newAvgCost;
        $balance->updated_at    = now();
        $balance->save();

        StockMovement::create([
            'reference_number'  => $referenceNumber,
            'reference_type'    => $referenceType,
            'product_id'        => $productId,
            'movement_type'     => $movementType,
            'quantity'          => DecimalService::toQty($quantity),
            'unit_id'           => $unitId,
            'conversion_factor' => DecimalService::toQty($conversionFactor),
            'quantity_base'     => $qtyBase,
            'unit_cost'         => $unitCostPcs !== null ? DecimalService::toMoney($unitCostPcs) : null,
            'supplier_id'       => $supplierId,
            'description'       => $description,
            'location'          => $location,
            'created_by'        => $createdBy,
        ]);
    }

    /**
     * Kurangi stok di lokasi tertentu.
     * location='gudang' pakai quantity_base / avg_cost.
     * location='pasar'  pakai market_quantity_base / market_avg_cost.
     *
     * @throws \RuntimeException when stock is insufficient
     */
    public function decreaseStock(
        int     $productId,
        float   $quantityBase,
        string  $referenceNumber,
        string  $referenceType,
        float   $quantity,
        int     $unitId,
        float   $conversionFactor,
        int     $createdBy,
        ?string $description = null,
        string  $location    = 'gudang',
    ): string {
        $qtyBase = DecimalService::toQty($quantityBase);

        $balance = StockBalance::firstOrCreate(
            ['product_id' => $productId],
            ['quantity_base' => '0.0000', 'avg_cost' => '0.0000',
             'market_quantity_base' => '0.0000', 'market_avg_cost' => '0.0000'],
        );

        if ($location === 'pasar') {
            $available       = (string) $balance->market_quantity_base;
            $avgCostSnapshot = (string) $balance->market_avg_cost;

            if (bccomp($available, $qtyBase, DecimalService::QUANTITY_SCALE) < 0) {
                $name = Product::find($productId)?->name ?? "Produk #{$productId}";
                throw new \RuntimeException(
                    "Stok pasar {$name} tidak mencukupi (tersedia: {$available}, dibutuhkan: {$qtyBase})."
                );
            }

            $balance->market_quantity_base = bcsub($available, $qtyBase, DecimalService::QUANTITY_SCALE);
            $balance->updated_at           = now();
            $balance->save();
        } else {
            $available       = (string) $balance->quantity_base;
            $avgCostSnapshot = (string) $balance->avg_cost;

            if (bccomp($available, $qtyBase, DecimalService::QUANTITY_SCALE) < 0) {
                $name = Product::find($productId)?->name ?? "Produk #{$productId}";
                throw new \RuntimeException(
                    "Stok {$name} tidak mencukupi (tersedia: {$available}, dibutuhkan: {$qtyBase})."
                );
            }

            $balance->quantity_base = bcsub($available, $qtyBase, DecimalService::QUANTITY_SCALE);
            $balance->updated_at    = now();
            $balance->save();
        }

        StockMovement::create([
            'reference_number'  => $referenceNumber,
            'reference_type'    => $referenceType,
            'product_id'        => $productId,
            'movement_type'     => 'OUT',
            'quantity'          => DecimalService::toQty($quantity),
            'unit_id'           => $unitId,
            'conversion_factor' => DecimalService::toQty($conversionFactor),
            'quantity_base'     => $qtyBase,
            'unit_cost'         => $avgCostSnapshot,
            'description'       => $description,
            'location'          => $location,
            'created_by'        => $createdBy,
        ]);

        return $avgCostSnapshot;
    }

    /**
     * Transfer stok antara gudang dan pasar.
     *
     * direction='out'    : gudang → pasar  (movement_type=OUT,    reference_type='adjustment')
     * direction='return' : pasar  → gudang (movement_type=RETURN,  reference_type='adjustment')
     *
     * Avg biaya asal tidak berubah.
     * Avg tujuan dihitung weighted average.
     *
     * @throws \RuntimeException if source stock insufficient
     * @return string referenceNumber yang dibuat
     */
    public function transfer(
        int    $productId,
        float  $quantityBase,
        string $direction,
        string $referenceNumber,
        int    $unitId,
        float  $quantity,
        float  $conversionFactor,
        int    $createdBy,
        ?string $description = null,
    ): string {
        $qtyBase = DecimalService::toQty($quantityBase);

        $balance = StockBalance::firstOrCreate(
            ['product_id' => $productId],
            ['quantity_base' => '0.0000', 'avg_cost' => '0.0000',
             'market_quantity_base' => '0.0000', 'market_avg_cost' => '0.0000'],
        );

        if ($direction === 'out') {
            // source = gudang, destination = pasar
            $srcQty = (string) $balance->quantity_base;
            if (bccomp($srcQty, $qtyBase, DecimalService::QUANTITY_SCALE) < 0) {
                $name = Product::find($productId)?->name ?? "Produk #{$productId}";
                throw new \RuntimeException(
                    "Stok gudang {$name} tidak mencukupi (tersedia: {$srcQty}, dibutuhkan: {$qtyBase})."
                );
            }

            $unitCost = (string) $balance->avg_cost; // avg gudang = unit_cost movement

            // Kurangi gudang
            $balance->quantity_base = bcsub($srcQty, $qtyBase, DecimalService::QUANTITY_SCALE);

            // Tambah pasar, hitung weighted avg pasar
            $oldMarketQty = (string) $balance->market_quantity_base;
            $oldMarketAvg = (string) $balance->market_avg_cost;
            $newMarketQty = bcadd($oldMarketQty, $qtyBase, DecimalService::QUANTITY_SCALE);

            $marketQtyPositive = bccomp($oldMarketQty, '0', DecimalService::QUANTITY_SCALE) > 0;
            $marketAvgPositive = bccomp($oldMarketAvg, '0', 4) > 0;

            if ($marketQtyPositive && $marketAvgPositive) {
                $numerator          = bcadd(bcmul($oldMarketQty, $oldMarketAvg, 10), bcmul($qtyBase, $unitCost, 10), 10);
                $newMarketAvg       = bcdiv($numerator, $newMarketQty, 4);
            } else {
                $newMarketAvg = $unitCost;
            }

            $balance->market_quantity_base = $newMarketQty;
            $balance->market_avg_cost      = $newMarketAvg;
            $movementType = 'OUT';
        } else {
            // direction = 'return': source = pasar, destination = gudang
            $srcQty = (string) $balance->market_quantity_base;
            if (bccomp($srcQty, $qtyBase, DecimalService::QUANTITY_SCALE) < 0) {
                $name = Product::find($productId)?->name ?? "Produk #{$productId}";
                throw new \RuntimeException(
                    "Stok pasar {$name} tidak mencukupi (tersedia: {$srcQty}, dibutuhkan: {$qtyBase})."
                );
            }

            $unitCost = (string) $balance->market_avg_cost; // avg pasar = unit_cost movement

            // Kurangi pasar
            $balance->market_quantity_base = bcsub($srcQty, $qtyBase, DecimalService::QUANTITY_SCALE);

            // Tambah gudang, hitung weighted avg gudang
            $oldGudangQty = (string) $balance->quantity_base;
            $oldGudangAvg = (string) $balance->avg_cost;
            $newGudangQty = bcadd($oldGudangQty, $qtyBase, DecimalService::QUANTITY_SCALE);

            $gudangQtyPositive = bccomp($oldGudangQty, '0', DecimalService::QUANTITY_SCALE) > 0;
            $gudangAvgPositive = bccomp($oldGudangAvg, '0', 4) > 0;

            if ($gudangQtyPositive && $gudangAvgPositive) {
                $numerator    = bcadd(bcmul($oldGudangQty, $oldGudangAvg, 10), bcmul($qtyBase, $unitCost, 10), 10);
                $newGudangAvg = bcdiv($numerator, $newGudangQty, 4);
            } else {
                $newGudangAvg = $unitCost;
            }

            $balance->quantity_base = $newGudangQty;
            $balance->avg_cost      = $newGudangAvg;
            $movementType = 'RETURN';
        }

        $balance->updated_at = now();
        $balance->save();

        StockMovement::create([
            'reference_number'  => $referenceNumber,
            'reference_type'    => 'adjustment',
            'product_id'        => $productId,
            'movement_type'     => $movementType,
            'quantity'          => DecimalService::toQty($quantity),
            'unit_id'           => $unitId,
            'conversion_factor' => DecimalService::toQty($conversionFactor),
            'quantity_base'     => $qtyBase,
            'unit_cost'         => $unitCost,
            'description'       => $description ?? ($direction === 'out' ? 'Keluar ke pasar' : 'Kembali dari pasar'),
            'location'          => 'pasar',
            'created_by'        => $createdBy,
        ]);

        return $referenceNumber;
    }

    /**
     * Koreksi stok — TIDAK mengubah avg_cost.
     */
    public function applyAdjustment(StockAdjustment $adj, User $reviewer): void
    {
        $balance = StockBalance::firstOrCreate(
            ['product_id' => $adj->product_id],
            ['quantity_base' => '0.0000', 'avg_cost' => '0.0000',
             'market_quantity_base' => '0.0000', 'market_avg_cost' => '0.0000'],
        );

        $physicalCount = DecimalService::toQty($adj->physical_count);
        $difference    = DecimalService::toQty($adj->difference);

        $balance->quantity_base = $physicalCount;
        $balance->updated_at    = now();
        $balance->save();

        $product = Product::find($adj->product_id);

        StockMovement::create([
            'reference_number'  => "ADJ-{$adj->id}",
            'reference_type'    => 'adjustment',
            'product_id'        => $adj->product_id,
            'movement_type'     => 'ADJUSTMENT',
            'quantity'          => bcabs($difference),
            'unit_id'           => $product?->base_unit_id ?? 1,
            'conversion_factor' => '1.0000',
            'quantity_base'     => $difference,
            'unit_cost'         => null,
            'description'       => $adj->reason,
            'location'          => 'gudang',
            'created_by'        => $reviewer->id,
        ]);
    }
}

function bcabs(string $value): string
{
    return ltrim($value, '-');
}
