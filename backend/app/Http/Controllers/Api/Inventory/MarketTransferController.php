<?php

namespace App\Http\Controllers\Api\Inventory;

use App\Http\Controllers\Controller;
use App\Models\StockMovement;
use App\Services\DecimalService;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * POST /api/inventory/market (permission: inventory.adjust.approve)
 *
 * direction "out"    → stok gudang berkurang, stok pasar bertambah  (movement OUT)
 * direction "return" → stok pasar berkurang,  stok gudang bertambah (movement RETURN)
 *
 * Nomor referensi: PSR-YYYYMMDD-NNN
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

        $referenceNumber = null;

        DB::transaction(function () use ($v, $unitModel, $conversionFactor, $quantityBase, $request, &$referenceNumber) {
            $referenceNumber = $this->nextReference();

            $this->inventory->transfer(
                productId:        (int)   $v['product_id'],
                quantityBase:     $quantityBase,
                direction:                $v['direction'],
                referenceNumber:          $referenceNumber,
                unitId:           (int)   $v['unit_id'],
                quantity:         (float) $v['quantity'],
                conversionFactor:         $conversionFactor,
                createdBy:                $request->user()->id,
                description:              $v['notes'] ?? null,
            );
        });

        return response()->json([
            'message'         => $v['direction'] === 'out'
                ? 'Stok berhasil dicatat keluar ke pasar.'
                : 'Stok berhasil dicatat kembali dari pasar.',
            'referenceNumber' => $referenceNumber,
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

        $last = StockMovement::where('reference_number', 'like', "{$prefix}%")
            ->orderByDesc('reference_number')
            ->value('reference_number');

        $seq = $last
            ? (int) substr($last, strrpos($last, '-') + 1) + 1
            : 1;

        return $prefix . str_pad((string) $seq, 3, '0', STR_PAD_LEFT);
    }
}
