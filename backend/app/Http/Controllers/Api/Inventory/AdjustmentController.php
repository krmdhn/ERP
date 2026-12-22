<?php

namespace App\Http\Controllers\Api\Inventory;

use App\Http\Controllers\Controller;
use App\Models\StockAdjustment;
use App\Models\StockBalance;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Koreksi stok — super_admin langsung menerapkan tanpa perlu approval terpisah.
 * Permission required: inventory.adjust.approve
 *
 * POST /api/inventory/adjustments  → store (apply immediately in one step)
 * GET  /api/inventory/adjustments  → index (history)
 *
 * approve/reject endpoints dihapus.
 */
class AdjustmentController extends Controller
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function index(Request $request): JsonResponse
    {
        if (! $request->user()->can('finance.view')) {
            abort(403, 'Akses ditolak: admin tidak dapat melihat riwayat koreksi stok.');
        }
        $q = StockAdjustment::with(['product', 'requestedBy', 'reviewedBy'])->orderByDesc('created_at');
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->whereRaw('LOWER(reason) LIKE ?', ["%{$sl}%"]);
        }
        $pp   = min((int) $request->input('page_size', 10), 50);
        $data = $q->paginate($pp);

        return response()->json([
            'items'    => $data->map(fn ($a) => $this->fmt($a)),
            'total'    => $data->total(),
            'page'     => $data->currentPage(),
            'pageSize' => $data->perPage(),
        ]);
    }

    /**
     * Create and immediately apply an adjustment in one DB transaction.
     * The acting user is both requester and reviewer.
     */
    public function store(Request $request): JsonResponse
    {
        $v = $request->validate([
            'product_id'     => ['required', 'exists:products,id'],
            'physical_count' => ['required', 'numeric', 'min:0'],
            'reason'         => ['required', 'string', 'max:500'],
            'description'    => ['nullable', 'string'],
        ]);

        $user    = $request->user();
        $current = StockBalance::firstOrCreate(
            ['product_id' => $v['product_id']],
            ['quantity_base' => 0],
        );

        $adj = DB::transaction(function () use ($v, $user, $current) {
            $adj = StockAdjustment::create([
                'product_id'           => $v['product_id'],
                'current_system_stock' => $current->quantity_base,
                'physical_count'       => $v['physical_count'],
                'difference'           => $v['physical_count'] - (float) $current->quantity_base,
                'reason'               => $v['reason'],
                'description'          => $v['description'] ?? null,
                'status'               => 'pending',
                'requested_by'         => $user->id,
            ]);

            // Apply immediately — super_admin is authorised to do both
            $this->inventory->applyAdjustment($adj, $user);

            $adj->update([
                'status'      => 'approved',
                'reviewed_by' => $user->id,
                'reviewed_at' => now(),
            ]);

            return $adj;
        });

        return response()->json(['data' => $this->fmt($adj->fresh('product', 'requestedBy', 'reviewedBy'))], 201);
    }

    private function fmt(StockAdjustment $a): array
    {
        return [
            'id'                 => $a->id,
            'productId'          => $a->product_id,
            'currentSystemStock' => (float) $a->current_system_stock,
            'physicalCount'      => (float) $a->physical_count,
            'difference'         => (float) $a->difference,
            'reason'             => $a->reason,
            'description'        => $a->description,
            'status'             => $a->status,
            'requestedBy'        => $a->requestedBy?->name ?? '—',
            'reviewedBy'         => $a->reviewedBy?->name,
            'createdAt'          => $a->created_at?->toIso8601String(),
        ];
    }
}
