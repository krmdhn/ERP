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
 *
 * Concurrency note:
 *   lockForUpdate() is NOT used — it is a no-op on SQLite and was removed.
 *   SQLite serialises writes at the file level; DB::transaction() provides
 *   the necessary atomicity for single-instance deployments.
 */
class InventoryService
{
    /**
     * @param  string|null  $unitCostPcs  Harga modal per pcs (satuan dasar), sudah dikonversi
     *                                    dari cost_price / conversion_factor oleh pemanggil.
     *                                    Null = tidak update avg_cost (misal: penerimaan PO lama).
     * @param  int|null     $supplierId   FK ke suppliers, opsional.
     */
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
    ): void {
        $qtyBase = DecimalService::toQty($quantityBase);

        $balance = StockBalance::firstOrCreate(
            ['product_id' => $productId],
            ['quantity_base' => '0.0000', 'avg_cost' => '0.0000'],
        );

        // ── Moving Average ────────────────────────────────────────────────────
        $newAvgCost = $balance->avg_cost; // default: tidak berubah

        if ($unitCostPcs !== null) {
            $costPcs  = DecimalService::toMoney($unitCostPcs); // 2 desimal cukup untuk rupiah
            $oldQty   = (string) $balance->quantity_base;
            $oldAvg   = (string) $balance->avg_cost;

            $oldQtyPositive = bccomp($oldQty, '0', DecimalService::QUANTITY_SCALE) > 0;
            $oldAvgPositive = bccomp($oldAvg, '0', 4) > 0;

            if ($oldQtyPositive && $oldAvgPositive) {
                // avg_baru = (stok_lama*avg_lama + masuk_pcs*modal_pcs) / (stok_lama + masuk_pcs)
                $numerator   = bcadd(
                    bcmul($oldQty, $oldAvg, 10),
                    bcmul($qtyBase, $costPcs, 10),
                    10
                );
                $denominator = bcadd($oldQty, $qtyBase, DecimalService::QUANTITY_SCALE);
                $newAvgCost  = bcdiv($numerator, $denominator, 4);
            } else {
                // Stok habis atau belum pernah ada — avg_cost = modal_pcs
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
            'created_by'        => $createdBy,
        ]);
    }

    /**
     * Kurangi stok. Kembalikan avg_cost saat ini untuk snapshot di SalesOrderItem.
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
    ): string {
        $qtyBase = DecimalService::toQty($quantityBase);

        $balance = StockBalance::firstOrCreate(
            ['product_id' => $productId],
            ['quantity_base' => '0.0000', 'avg_cost' => '0.0000'],
        );

        if (bccomp((string) $balance->quantity_base, $qtyBase, DecimalService::QUANTITY_SCALE) < 0) {
            $name = Product::find($productId)?->name ?? "Produk #{$productId}";
            throw new \RuntimeException(
                "Stok {$name} tidak mencukupi (tersedia: {$balance->quantity_base}, dibutuhkan: {$qtyBase})."
            );
        }

        $avgCostSnapshot = (string) $balance->avg_cost;

        $newBalance = bcsub((string) $balance->quantity_base, $qtyBase, DecimalService::QUANTITY_SCALE);
        $balance->quantity_base = $newBalance;
        $balance->updated_at    = now();
        $balance->save();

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
            'created_by'        => $createdBy,
        ]);

        return $avgCostSnapshot;
    }

    /**
     * Koreksi stok — TIDAK mengubah avg_cost.
     */
    public function applyAdjustment(StockAdjustment $adj, User $reviewer): void
    {
        $balance = StockBalance::firstOrCreate(
            ['product_id' => $adj->product_id],
            ['quantity_base' => '0.0000', 'avg_cost' => '0.0000'],
        );

        $physicalCount = DecimalService::toQty($adj->physical_count);
        $difference    = DecimalService::toQty($adj->difference);

        // avg_cost tidak diubah — hanya quantity_base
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
            'unit_cost'         => null, // koreksi tidak punya harga modal
            'description'       => $adj->reason,
            'created_by'        => $reviewer->id,
        ]);
    }
}

/**
 * BCMath does not have a built-in abs(); implement via string check.
 */
function bcabs(string $value): string
{
    return ltrim($value, '-');
}
