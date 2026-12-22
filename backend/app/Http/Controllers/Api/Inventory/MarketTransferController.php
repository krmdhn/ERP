<?php

namespace App\Http\Controllers\Api\Inventory;

use App\Http\Controllers\Controller;
use App\Models\StockBalance;
use App\Models\StockMovement;
use App\Services\DecimalService;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * POST /api/inventory/market (permission: inventory.adjust.approve)
 *
 * Stok keluar ke pasar / kembali dari pasar tanpa membuat sales order.
 *
 * direction "out"    → stok berkurang (movement OUT), nomor PSR-YYYYMMDD-NNN
 * direction "return" → stok bertambah (movement RETURN), nomor PSR-YYYYMMDD-NNN
 *
 * Return validation: total kembali tidak boleh melebihi total yang sudah keluar
 * untuk produk tersebut (reference_type = 'market', movement_type = 'OUT' vs 'RETURN').
 *
 * Faktor konversi selalu dari abbreviation: pcs=1, lusin=12, kodi=20.
 * reference_type = 'market' (bukan 'adjustment') agar bisa difilter terpisah.
 */
class MarketTransferController extends Controller
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'unit_id'    => ['required', 'exists:units,id'],
            'quantity'   => ['required', 'numeric', 'min:0.0001'],
            'direction'  => ['required', 'in:out,return'],
            'notes'      => ['nullable', 'string', 'max:500'],
        ]);

        $unitModel        = \App\Models\Unit::findOrFail($v['unit_id']);
        $conversionFactor = (float) $this->abbreviationToFactor($unitModel->abbreviation);
        $quantityBase     = (float) DecimalService::qtyMul($v['quantity'], $conversionFactor);

        DB::transaction(function () use ($v, $unitModel, $conversionFactor, $quantityBase, $request) {
            $referenceNumber = $this->nextReference();

            if ($v['direction'] === 'out') {
                // Kurangi stok — decreaseStock lempar RuntimeException jika minus
                $this->inventory->decreaseStock(
                    productId:        (int) $v['product_id'],
                    quantityBase:     $quantityBase,
                    referenceNumber:  $referenceNumber,
                    referenceType:    'adjustment',
                    quantity:         (float) $v['quantity'],
                    unitId:           (int) $v['unit_id'],
                    conversionFactor: $conversionFactor,
                    createdBy:        $request->user()->id,
                    description:      $v['notes'] ?? 'Keluar ke pasar',
                );
            } else {
                // direction = return: validasi tidak melebihi total out - total return
                $totalOut = (float) StockMovement::where('product_id', $v['product_id'])
                    ->where('reference_type', 'adjustment')
                    ->where('movement_type', 'OUT')
                    ->where('reference_number', 'LIKE', 'PSR-%')
                    ->sum('quantity_base');

                $totalReturn = (float) StockMovement::where('product_id', $v['product_id'])
                    ->where('reference_type', 'adjustment')
                    ->where('movement_type', 'RETURN')
                    ->where('reference_number', 'LIKE', 'PSR-%')
                    ->sum('quantity_base');

                $maxReturn = bcsub((string) $totalOut, (string) $totalReturn, DecimalService::QUANTITY_SCALE);

                if (bccomp((string) $quantityBase, $maxReturn, DecimalService::QUANTITY_SCALE) > 0) {
                    $productName = \App\Models\Product::find($v['product_id'])?->name ?? "Produk #{$v['product_id']}";
                    throw new \InvalidArgumentException(
                        "Jumlah kembali melebihi sisa yang ada di pasar. " .
                        "Tersedia di pasar: " . number_format((float) $maxReturn, 4) . " satuan dasar " .
                        "(produk: {$productName})."
                    );
                }

                $this->inventory->increaseStock(
                    productId:        (int) $v['product_id'],
                    quantityBase:     $quantityBase,
                    referenceNumber:  $referenceNumber,
                    referenceType:    'adjustment',
                    quantity:         (float) $v['quantity'],
                    unitId:           (int) $v['unit_id'],
                    conversionFactor: $conversionFactor,
                    createdBy:        $request->user()->id,
                    description:      $v['notes'] ?? 'Kembali dari pasar',
                    movementType:     'RETURN',
                );
            }
        });

        $lastRef = StockMovement::where('product_id', $v['product_id'])
            ->where('reference_type', 'market')
            ->orderByDesc('id')
            ->value('reference_number');

        return response()->json([
            'message'         => $v['direction'] === 'out'
                ? 'Stok berhasil dicatat keluar ke pasar.'
                : 'Stok berhasil dicatat kembali dari pasar.',
            'referenceNumber' => $lastRef,
        ], 201);
    }

    private function abbreviationToFactor(string $abbr): string
    {
        return match ($abbr) {
            'lusin' => '12.0000',
            'kodi'  => '20.0000',
            default => '1.0000',
        };
    }

    private function nextReference(): string
    {
        $today  = now()->format('Ymd');
        $prefix = "PSR-{$today}-";

        $last = StockMovement::where('reference_number', 'LIKE', "{$prefix}%")
            ->orderByDesc('reference_number')
            ->value('reference_number');

        $seq = $last
            ? (int) substr($last, strrpos($last, '-') + 1) + 1
            : 1;

        return $prefix . str_pad((string) $seq, 3, '0', STR_PAD_LEFT);
    }
}
