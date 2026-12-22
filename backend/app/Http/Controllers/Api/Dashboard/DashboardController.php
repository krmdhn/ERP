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
        [$from,$to] = $this->range($request);
        $canFinance = $request->user()->can('finance.view');

        $data = [
            'totalProducts'         => Product::where('status','active')->count(),
            'totalAvailableStock'   => (float)StockBalance::sum('quantity_base'),
            'purchasesCount'        => PurchaseOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->count(),
            'salesCount'            => SalesOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->count(),
            'lowStockCount'         => Product::where('status','active')->whereHas('stockBalance',fn($q)=>$q->whereColumn('quantity_base','<=','products.minimum_stock'))->count(),
            'salesTotalAmount'      => (float)SalesOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->where('status','COMPLETED')->sum('total_amount'),
            'purchasesTotalAmount'  => (float)PurchaseOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->where('status','COMPLETED')->sum('total_amount'),
            'movementIn'            => (float)StockMovement::where('movement_type','IN')->whereBetween('created_at',[$from.' 00:00:00',$to.' 23:59:59'])->sum('quantity_base'),
            'movementOut'           => (float)StockMovement::where('movement_type','OUT')->whereBetween('created_at',[$from.' 00:00:00',$to.' 23:59:59'])->sum('quantity_base'),
            'movementAdjustment'    => (float)StockMovement::where('movement_type','ADJUSTMENT')->whereBetween('created_at',[$from.' 00:00:00',$to.' 23:59:59'])->sum('quantity_base'),
        ];

        if ($canFinance) {
            // Laba hari ini: SUM(subtotal) - SUM(unit_cost * quantity * conversion_factor)
            // Hanya item yang unit_cost > 0
            $todayItems = SalesOrderItem::whereHas(
                    'salesOrder',
                    fn($q) => $q->where('status','COMPLETED')
                                ->whereDate('date','>=',$from)
                                ->whereDate('date','<=',$to)
                )->where('unit_cost', '>', 0)->get();

            $totalRevenue = $todayItems->sum(fn($i) => (float)$i->subtotal);
            $totalCogs    = $todayItems->sum(
                fn($i) => (float)bcmul(
                    bcmul((string)$i->unit_cost, (string)$i->quantity, 4),
                    (string)$i->conversion_factor,
                    2
                )
            );
            $data['todayProfit']         = round($totalRevenue - $totalCogs, 2);
            $data['totalInventoryValue'] = (float) DB::selectOne(
                'SELECT SUM(CAST(quantity_base AS REAL) * CAST(avg_cost AS REAL)) as val FROM stock_balances'
            )?->val ?? 0.0;
        }

        return response()->json(['data' => $data]);
    }

    public function recentTransactions(Request $request): JsonResponse
    {
        [$from,$to] = $this->range($request);
        $purchases = PurchaseOrder::with('supplier')->whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->orderByDesc('created_at')->limit(10)->get()->map(fn($po)=>['id'=>$po->id,'referenceNumber'=>$po->purchase_number,'type'=>'purchase','date'=>$po->created_at?->toIso8601String(),'party'=>$po->supplier?->name??'—','totalAmount'=>(float)$po->total_amount,'status'=>$po->status]);
        $sales = SalesOrder::with('customer')->whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->orderByDesc('created_at')->limit(10)->get()->map(fn($so)=>['id'=>$so->id,'referenceNumber'=>$so->sales_number,'type'=>'sales','date'=>$so->created_at?->toIso8601String(),'party'=>$so->display_name,'totalAmount'=>(float)$so->total_amount,'status'=>$so->status]);
        return response()->json(['data'=>$purchases->concat($sales)->sortByDesc('date')->values()->take(10)]);
    }

    public function lowStock(): JsonResponse
    {
        $items = Product::with(['baseUnit','stockBalance'])->where('status','active')->get()->filter(fn($p)=>(float)($p->stockBalance?->quantity_base??0)<=$p->minimum_stock)->map(fn($p)=>['productId'=>$p->id,'sku'=>$p->sku,'name'=>$p->name,'availableStock'=>(float)($p->stockBalance?->quantity_base??0),'baseUnit'=>$p->baseUnit?->abbreviation??'?','minimumStock'=>$p->minimum_stock])->values();
        return response()->json(['data'=>$items]);
    }

    private function range(Request $request): array
    {
        $period = $request->input('period','today');
        $today  = Carbon::today()->toDateString();
        return match($period){
            'last7'  => [Carbon::today()->subDays(6)->toDateString(),$today],
            'last30' => [Carbon::today()->subDays(29)->toDateString(),$today],
            'custom' => [$request->input('from',$today),$request->input('to',$today)],
            default  => [$today,$today],
        };
    }
}
