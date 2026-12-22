<?php
namespace App\Http\Controllers\Api\Inventory;
use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StockController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $canFinance  = $request->user()->can('finance.view');
        $statusFilter = $request->input('status');

        $q = Product::with(['baseUnit', 'stockBalance', 'category'])->where('status', 'active');

        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(sku) LIKE ?', ["%{$sl}%"]));
        }
        if ($c = $request->category_id) $q->where('category_id', $c);

        $pp   = min((int) $request->input('page_size', 10), 50);
        $data = $q->orderBy('name')->paginate($pp);

        $items = $data->map(function (Product $p) use ($statusFilter, $canFinance) {
            $available = (float) ($p->stockBalance?->quantity_base ?? 0);
            $status    = $available <= $p->minimum_stock ? 'low' : 'normal';

            if ($statusFilter && $statusFilter !== $status) return null;

            $row = [
                'productId'    => $p->id,
                'sku'          => $p->sku,
                'name'         => $p->name,
                'categoryId'   => $p->category_id,
                'categoryName' => $p->category?->name ?? '—',
                'availableStock' => $available,
                'baseUnit'     => $p->baseUnit?->abbreviation ?? '?',
                'minimumStock' => $p->minimum_stock,
                'status'       => $status,
            ];

            if ($canFinance) {
                $row['avgCost'] = (float) ($p->stockBalance?->avg_cost ?? 0);
            }

            return $row;
        })->filter()->values();

        return response()->json([
            'items'    => $items,
            'total'    => $data->total(),
            'page'     => $data->currentPage(),
            'pageSize' => $data->perPage(),
        ]);
    }
}
