<?php
namespace App\Http\Controllers\Api\Dashboard;
use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\SalesOrder;
use App\Models\SalesOrderItem;
use App\Models\StockBalance;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        [$from, $to] = $this->range($request);
        $canFinance  = $request->user()->can('finance.view');
        $location    = $canFinance ? $request->input('location', 'gudang') : 'pasar';

        if ($location === 'pasar') {
            $data = $this->pasarSummary($from, $to, $canFinance);
        } else {
            $data = $this->gudangSummary($from, $to, $canFinance);
        }

        return response()->json(['data' => $data]);
    }

    public function recentTransactions(Request $request): JsonResponse
    {
        [$from, $to] = $this->range($request);
        $canFinance  = $request->user()->can('finance.view');
        $location    = $canFinance ? $request->input('location', 'gudang') : 'pasar';

        // Filter sales by location
        $sales = SalesOrder::with('customer')
            ->whereDate('date', '>=', $from)
            ->whereDate('date', '<=', $to)
            ->whereNotIn('status', ['CANCELLED'])
            ->where('location', $location)
            ->orderByDesc('created_at')
            ->limit(10)
            ->get()
            ->map(fn ($so) => [
                'id'              => $so->id,
                'referenceNumber' => $so->sales_number,
                'type'            => 'sales',
                'date'            => $so->created_at?->toIso8601String(),
                'party'           => $so->display_name,
                'totalAmount'     => (float) $so->total_amount,
                'status'          => $so->status,
                'location'        => $so->location ?? 'gudang',
            ]);

        // Purchases only appear on gudang dashboard
        if ($location === 'gudang') {
            $purchases = PurchaseOrder::with('supplier')
                ->whereDate('date', '>=', $from)
                ->whereDate('date', '<=', $to)
                ->whereNotIn('status', ['CANCELLED'])
                ->orderByDesc('created_at')
                ->limit(10)
                ->get()
                ->map(fn ($po) => [
                    'id'              => $po->id,
                    'referenceNumber' => $po->purchase_number,
                    'type'            => 'purchase',
                    'date'            => $po->created_at?->toIso8601String(),
                    'party'           => $po->supplier?->name ?? '—',
                    'totalAmount'     => (float) $po->total_amount,
                    'status'          => $po->status,
                    'location'        => 'gudang',
                ]);

            $result = $purchases->concat($sales)->sortByDesc('date')->values()->take(10);
        } else {
            $result = $sales->sortByDesc('date')->values()->take(10);
        }

        return response()->json(['data' => $result]);
    }

    public function lowStock(Request $request): JsonResponse
    {
        if (! $request->user()->can('finance.view')) {
            abort(403, 'Akses ditolak: admin tidak dapat melihat stok menipis gudang.');
        }
        $items = Product::with(['baseUnit', 'stockBalance'])
            ->where('status', 'active')
            ->get()
            ->filter(fn ($p) => (float) ($p->stockBalance?->quantity_base ?? 0) <= $p->minimum_stock)
            ->map(fn ($p) => [
                'productId'    => $p->id,
                'sku'          => $p->sku,
                'name'         => $p->name,
                'availableStock' => (float) ($p->stockBalance?->quantity_base ?? 0),
                'baseUnit'     => $p->baseUnit?->abbreviation ?? '?',
                'minimumStock' => $p->minimum_stock,
            ])
            ->values();
        return response()->json(['data' => $items]);
    }

    /**
     * GET /dashboard/market-stock
     * Produk yang punya stok pasar > 0.
     */
    public function marketStock(Request $request): JsonResponse
    {
        $canFinance = $request->user()->can('finance.view');

        $items = Product::with(['baseUnit', 'stockBalance', 'category'])
            ->where('status', 'active')
            ->whereHas('stockBalance', fn ($q) => $q->where('market_quantity_base', '>', 0))
            ->orderBy('name')
            ->get()
            ->map(function (Product $p) use ($canFinance) {
                $row = [
                    'productId'   => $p->id,
                    'sku'         => $p->sku,
                    'name'        => $p->name,
                    'categoryName' => $p->category?->name ?? '—',
                    'marketStock' => (float) ($p->stockBalance?->market_quantity_base ?? 0),
                    'baseUnit'    => $p->baseUnit?->abbreviation ?? '?',
                ];
                if ($canFinance) {
                    $row['marketAvgCost'] = (float) ($p->stockBalance?->market_avg_cost ?? 0);
                }
                return $row;
            });

        return response()->json(['data' => $items]);
    }

    // ── Private builders ──────────────────────────────────────────────────────

    private function gudangSummary(string $from, string $to, bool $canFinance): array
    {
        $today = Carbon::today()->toDateString();

        $data = [
            'location'              => 'gudang',
            'totalProducts'         => Product::where('status', 'active')->count(),
            'lowStockCount'         => Product::where('status', 'active')
                ->whereHas('stockBalance', fn ($q) => $q->whereColumn('quantity_base', '<=', 'products.minimum_stock'))
                ->count(),
            'transferToMarketToday' => (float) StockMovement::where('movement_type', 'OUT')
                ->where('reference_type', 'adjustment')
                ->where('reference_number', 'like', 'PSR-%')
                ->whereDate('created_at', $today)
                ->sum('quantity_base'),
            'salesCount'            => SalesOrder::whereDate('date', '>=', $from)
                ->whereDate('date', '<=', $to)
                ->whereNotIn('status', ['CANCELLED'])
                ->where('location', 'gudang')
                ->count(),
            'salesTotalAmount'      => (float) SalesOrder::whereDate('date', '>=', $from)
                ->whereDate('date', '<=', $to)
                ->where('status', 'COMPLETED')
                ->where('location', 'gudang')
                ->sum('total_amount'),
            'purchasesCount'        => PurchaseOrder::whereDate('date', '>=', $from)
                ->whereDate('date', '<=', $to)
                ->whereNotIn('status', ['CANCELLED'])
                ->count(),
            'purchasesTotalAmount'  => (float) PurchaseOrder::whereDate('date', '>=', $from)
                ->whereDate('date', '<=', $to)
                ->where('status', 'COMPLETED')
                ->sum('total_amount'),
            'movementIn'            => (float) StockMovement::where('movement_type', 'IN')
                ->whereBetween('created_at', [$from . ' 00:00:00', $to . ' 23:59:59'])
                ->sum('quantity_base'),
            'movementOut'           => (float) StockMovement::where('movement_type', 'OUT')
                ->whereBetween('created_at', [$from . ' 00:00:00', $to . ' 23:59:59'])
                ->sum('quantity_base'),
            'movementAdjustment'    => (float) StockMovement::where('movement_type', 'ADJUSTMENT')
                ->whereBetween('created_at', [$from . ' 00:00:00', $to . ' 23:59:59'])
                ->sum('quantity_base'),
            'totalAvailableStock'   => (float) StockBalance::sum('quantity_base'),
        ];

        if ($canFinance) {
            $items = SalesOrderItem::whereHas(
                'salesOrder',
                fn ($q) => $q->where('status', 'COMPLETED')
                    ->whereDate('date', '>=', $from)
                    ->whereDate('date', '<=', $to)
                    ->where('location', 'gudang')
            )->where('unit_cost', '>', 0)->get();

            $revenue = $items->sum(fn ($i) => (float) $i->subtotal);
            $cogs    = $items->sum(
                fn ($i) => (float) bcmul(bcmul((string) $i->unit_cost, (string) $i->quantity, 4), (string) $i->conversion_factor, 2)
            );
            $data['todayProfit']         = round($revenue - $cogs, 2);
            $data['totalInventoryValue'] = (float) DB::selectOne(
                'SELECT SUM(CAST(quantity_base AS REAL) * CAST(avg_cost AS REAL)) as val FROM stock_balances'
            )?->val ?? 0.0;
        }

        return $data;
    }

    private function pasarSummary(string $from, string $to, bool $canFinance): array
    {
        $data = [
            'location'         => 'pasar',
            'totalMarketStock' => (float) StockBalance::sum('market_quantity_base'),
            'salesCount'       => SalesOrder::whereDate('date', '>=', $from)
                ->whereDate('date', '<=', $to)
                ->whereNotIn('status', ['CANCELLED'])
                ->where('location', 'pasar')
                ->count(),
            'salesTotalAmount' => (float) SalesOrder::whereDate('date', '>=', $from)
                ->whereDate('date', '<=', $to)
                ->where('status', 'COMPLETED')
                ->where('location', 'pasar')
                ->sum('total_amount'),
        ];

        if ($canFinance) {
            $items = SalesOrderItem::whereHas(
                'salesOrder',
                fn ($q) => $q->where('status', 'COMPLETED')
                    ->whereDate('date', '>=', $from)
                    ->whereDate('date', '<=', $to)
                    ->where('location', 'pasar')
            )->where('unit_cost', '>', 0)->get();

            $revenue = $items->sum(fn ($i) => (float) $i->subtotal);
            $cogs    = $items->sum(
                fn ($i) => (float) bcmul(bcmul((string) $i->unit_cost, (string) $i->quantity, 4), (string) $i->conversion_factor, 2)
            );
            $data['todayProfit']       = round($revenue - $cogs, 2);
            $data['totalMarketValue']  = (float) DB::selectOne(
                'SELECT SUM(CAST(market_quantity_base AS REAL) * CAST(market_avg_cost AS REAL)) as val FROM stock_balances'
            )?->val ?? 0.0;
        }

        return $data;
    }

    private function range(Request $request): array
    {
        $period = $request->input('period', 'today');
        $today  = Carbon::today()->toDateString();
        return match ($period) {
            'last7'  => [Carbon::today()->subDays(6)->toDateString(), $today],
            'last30' => [Carbon::today()->subDays(29)->toDateString(), $today],
            'custom' => [$request->input('from', $today), $request->input('to', $today)],
            default  => [$today, $today],
        };
    }
}
