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
 * Concurrency note:
 *   lockForUpdate() is NOT used — it is a no-op on SQLite and was removed.
 *   SQLite serialises writes at the file level; DB::transaction() provides
 *   the necessary atomicity for single-instance deployments.
 *   For multi-process production use (MySQL/PostgreSQL), add lockForUpdate()
 *   back when migrating to those engines.
 *
 * Decimal arithmetic:
 *   Stock comparison uses bccomp (via DecimalService) to avoid float
 *   precision errors (e.g. 0.1 + 0.2 ≠ 0.3 in IEEE 754).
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
        ?string $description = null,
    ): void {
        $qtyBase = DecimalService::toQty($quantityBase);

        $balance = StockBalance::firstOrCreate(
            ['product_id' => $productId],
            ['quantity_base' => '0.0000'],
        );

        $newBalance = bcadd((string) $balance->quantity_base, $qtyBase, DecimalService::QUANTITY_SCALE);
        $balance->quantity_base = $newBalance;
        $balance->updated_at    = now();
        $balance->save();

        StockMovement::create([
            'reference_number'  => $referenceNumber,
            'reference_type'    => $referenceType,
            'product_id'        => $productId,
            'movement_type'     => 'IN',
            'quantity'          => DecimalService::toQty($quantity),
            'unit_id'           => $unitId,
            'conversion_factor' => DecimalService::toQty($conversionFactor),
            'quantity_base'     => $qtyBase,
            'description'       => $description,
            'created_by'        => $createdBy,
        ]);
    }

    /**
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
    ): void {
        $qtyBase = DecimalService::toQty($quantityBase);

        $balance = StockBalance::firstOrCreate(
            ['product_id' => $productId],
            ['quantity_base' => '0.0000'],
        );

        // BCMath comparison: balance < required → insufficient
        if (bccomp((string) $balance->quantity_base, $qtyBase, DecimalService::QUANTITY_SCALE) < 0) {
            $name = Product::find($productId)?->name ?? "Produk #{$productId}";
            throw new \RuntimeException(
                "Stok {$name} tidak mencukupi (tersedia: {$balance->quantity_base}, dibutuhkan: {$qtyBase})."
            );
        }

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
            'description'       => $description,
            'created_by'        => $createdBy,
        ]);
    }

    public function applyAdjustment(StockAdjustment $adj, User $reviewer): void
    {
        $balance = StockBalance::firstOrCreate(
            ['product_id' => $adj->product_id],
            ['quantity_base' => '0.0000'],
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
