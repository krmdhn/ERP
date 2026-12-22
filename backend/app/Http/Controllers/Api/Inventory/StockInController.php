<?php

namespace App\Http\Controllers\Api\Inventory;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\ProductUnit;
use App\Models\StockMovement;
use App\Services\DecimalService;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * POST /api/inventory/stock-in (permission: inventory.adjust.approve)
 *
 * Menerima barang masuk dalam satu transaksi:
 *   1. Hitung unit_cost_pcs = cost_price / conversion_factor.
 *   2. Update avg_cost di stock_balances (moving average).
 *   3. Upsert product_prices (sale) untuk setiap harga jual yang diberikan.
 *   4. Catat StockMovement dengan unit_cost dan supplier_id.
 *
 * cost_price: harga beli per satuan yang dipilih (unit_id), wajib, > 0.
 * supplier_id: opsional FK ke suppliers.
 */
class StockInController extends Controller
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate([
            'product_id'  => ['required', 'exists:products,id'],
            'unit_id'     => ['required', 'exists:units,id'],
            'quantity'    => ['required', 'numeric', 'min:0.0001'],
            'cost_price'  => ['nullable', 'numeric', 'min:0.0001'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'notes'       => ['nullable', 'string', 'max:500'],
            'price_pcs'   => ['nullable', 'numeric', 'min:0'],
            'price_lusin' => ['nullable', 'numeric', 'min:0'],
            'price_kodi'  => ['nullable', 'numeric', 'min:0'],
        ]);

        $product = Product::with('baseUnit')->findOrFail($v['product_id']);

        // Faktor konversi selalu dari abbreviation (pcs=1, lusin=12, kodi=20)
        // bukan dari product_units — sesuai aturan fix #2.
        $unitModel = \App\Models\Unit::findOrFail($v['unit_id']);
        $conversionFactor = (float) $this->abbreviationToFactor($unitModel->abbreviation);
        $quantityBase     = (float) DecimalService::qtyMul($v['quantity'], $conversionFactor);

        // Pastikan product_units ada untuk satuan yang dipakai
        ProductUnit::firstOrCreate(
            ['product_id' => $v['product_id'], 'unit_id' => $v['unit_id']],
            ['conversion_factor' => $this->abbreviationToFactor($unitModel->abbreviation)],
        );

        // Harga modal per pcs (satuan dasar) = cost_price / conversion_factor
        $costPricePcs = isset($v['cost_price']) && $v['cost_price'] !== null
            ? bcdiv(
                DecimalService::toMoney($v['cost_price']),
                DecimalService::toQty($conversionFactor),
                4
            )
            : null;

        // Nomor BM dibuat di dalam transaksi (supaya atomic dengan movement)
        DB::transaction(function () use ($v, $conversionFactor, $quantityBase, $costPricePcs, $request) {
            $referenceNumber = $this->nextReference();

            // ── Upsert harga jual ───────────────────────────────────────────
            $priceMap = $this->resolvePriceMap($v);
            foreach ($priceMap as $unitAbbr => $amount) {
                $unitModel = \App\Models\Unit::where('abbreviation', $unitAbbr)->first();
                if (! $unitModel) continue;

                ProductUnit::firstOrCreate(
                    ['product_id' => $v['product_id'], 'unit_id' => $unitModel->id],
                    ['conversion_factor' => $this->abbreviationToFactor($unitAbbr)],
                );

                ProductPrice::updateOrCreate(
                    [
                        'product_id' => $v['product_id'],
                        'unit_id'    => $unitModel->id,
                        'price_type' => 'sale',
                    ],
                    [
                        'amount'         => DecimalService::toMoney($amount),
                        'effective_date' => '2000-01-01',
                    ],
                );
            }

            // ── Tambah stok + update avg_cost ───────────────────────────────
            $this->inventory->increaseStock(
                productId:        $v['product_id'],
                quantityBase:     $quantityBase,
                referenceNumber:  $referenceNumber,
                referenceType:    'purchase',
                quantity:         (float) $v['quantity'],
                unitId:           (int) $v['unit_id'],
                conversionFactor: $conversionFactor,
                createdBy:        $request->user()->id,
                description:      $v['notes'] ?? null,
                unitCostPcs:      isset($v['cost_price']) ? $costPricePcs : null,
                supplierId:       isset($v['supplier_id']) ? (int) $v['supplier_id'] : null,
            );

            // Update cost_price produk jika diisi
            if (isset($v['cost_price']) && $v['cost_price'] !== null) {
                \App\Models\Product::where('id', $v['product_id'])->update(['cost_price' => $costPricePcs]);
            }
        });

        // referenceNumber dibuat di dalam transaksi; re-query nilai terakhir untuk response
        $lastRef = StockMovement::where('product_id', $v['product_id'])
            ->where('movement_type', 'IN')
            ->orderByDesc('id')
            ->value('reference_number');

        return response()->json([
            'message'         => 'Barang masuk berhasil dicatat.',
            'referenceNumber' => $lastRef,
        ], 201);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private function resolvePriceMap(array $v): array
    {
        $map = [];
        foreach (['pcs', 'lusin', 'kodi'] as $abbr) {
            $key = "price_{$abbr}";
            if (isset($v[$key]) && $v[$key] !== null) {
                $map[$abbr] = $v[$key];
            }
        }
        return $map;
    }

    private function abbreviationToFactor(string $abbr): string
    {
        return match ($abbr) {
            'lusin' => '12.0000',
            'kodi'  => '20.0000',
            default => '1.0000',
        };
    }

    /**
     * Generate BM-YYYYMMDD-NNN di dalam transaksi aktif.
     * Race-safe karena DB::transaction() di SQLite serialises writes.
     */
    private function nextReference(): string
    {
        $today  = now()->format('Ymd');
        $prefix = "BM-{$today}-";

        $last = StockMovement::where('reference_number', 'LIKE', "{$prefix}%")
            ->orderByDesc('reference_number')
            ->value('reference_number');

        $seq = $last
            ? (int) substr($last, strrpos($last, '-') + 1) + 1
            : 1;

        return $prefix . str_pad((string) $seq, 3, '0', STR_PAD_LEFT);
    }
}
