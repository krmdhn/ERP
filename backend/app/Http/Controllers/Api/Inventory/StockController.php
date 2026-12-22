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
        $canFinance   = $request->user()->can('finance.view');
        $isAdmin      = ! $canFinance;
        $statusFilter = $request->input('status');
        $productId    = $request->input('product_id');

        $q = Product::with(['baseUnit', 'stockBalance', 'category'])->where('status', 'active');

        if ($productId) $q->where('id', $productId);

        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(sku) LIKE ?', ["%{$sl}%"]));
        }
        if ($c = $request->category_id) $q->where('category_id', $c);

        $pp   = min((int) $request->input('page_size', 10), 50);
        $data = $q->orderBy('name')->paginate($pp);

        $items = $data->map(function (Product $p) use ($statusFilter, $canFinance, $isAdmin) {
            $marketStock = (float) ($p->stockBalance?->market_quantity_base ?? 0);

            if ($isAdmin) {
                // Admin: status dari stok pasar, tidak ada availableStock gudang
                $status = $marketStock <= $p->minimum_stock ? 'low' : 'normal';
                if ($statusFilter && $statusFilter !== $status) return null;
                return [
                    'productId'    => $p->id,
                    'sku'          => $p->sku,
                    'name'         => $p->name,
                    'categoryId'   => $p->category_id,
                    'categoryName' => $p->category?->name ?? '—',
                    'marketStock'  => $marketStock,
                    'baseUnit'     => $p->baseUnit?->abbreviation ?? '?',
                    'minimumStock' => $p->minimum_stock,
                    'status'       => $status,
                ];
            }

            $available = (float) ($p->stockBalance?->quantity_base ?? 0);
            $status    = $available <= $p->minimum_stock ? 'low' : 'normal';

            if ($statusFilter && $statusFilter !== $status) return null;

            $row = [
                'productId'      => $p->id,
                'sku'            => $p->sku,
                'name'           => $p->name,
                'categoryId'     => $p->category_id,
                'categoryName'   => $p->category?->name ?? '—',
                'availableStock' => $available,
                'marketStock'    => $marketStock,
                'baseUnit'       => $p->baseUnit?->abbreviation ?? '?',
                'minimumStock'   => $p->minimum_stock,
                'status'         => $status,
            ];

            if ($canFinance) {
                $row['avgCost']       = (float) ($p->stockBalance?->avg_cost ?? 0);
                $row['marketAvgCost'] = (float) ($p->stockBalance?->market_avg_cost ?? 0);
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
