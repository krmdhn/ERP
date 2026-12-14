<?php
namespace App\Http\Controllers\Api\Dashboard;
use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\SalesOrder;
use App\Models\StockBalance;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        [$from,$to] = $this->range($request);
        // date columns store 'Y-m-d 00:00:00' — use whereDate for SQLite-safe day comparison
        return response()->json(['data'=>[
            'totalProducts'=>Product::where('status','active')->count(),
            'totalAvailableStock'=>(float)StockBalance::sum('quantity_base'),
            'purchasesCount'=>PurchaseOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->count(),
            'salesCount'=>SalesOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->count(),
            'lowStockCount'=>Product::where('status','active')->whereHas('stockBalance',fn($q)=>$q->whereColumn('quantity_base','<=','products.minimum_stock'))->count(),
            'salesTotalAmount'=>(float)SalesOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->where('status','COMPLETED')->sum('total_amount'),
            'purchasesTotalAmount'=>(float)PurchaseOrder::whereDate('date','>=',$from)->whereDate('date','<=',$to)->where('status','COMPLETED')->sum('total_amount'),
            'movementIn'=>(float)StockMovement::where('movement_type','IN')->whereBetween('created_at',[$from.' 00:00:00',$to.' 23:59:59'])->sum('quantity_base'),
            'movementOut'=>(float)StockMovement::where('movement_type','OUT')->whereBetween('created_at',[$from.' 00:00:00',$to.' 23:59:59'])->sum('quantity_base'),
            'movementAdjustment'=>(float)StockMovement::where('movement_type','ADJUSTMENT')->whereBetween('created_at',[$from.' 00:00:00',$to.' 23:59:59'])->sum('quantity_base'),
        ]]);
    }

    public function recentTransactions(Request $request): JsonResponse
    {
        [$from,$to] = $this->range($request);
        $purchases = PurchaseOrder::with('supplier')->whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->orderByDesc('created_at')->limit(10)->get()->map(fn($po)=>['id'=>$po->id,'referenceNumber'=>$po->purchase_number,'type'=>'purchase','date'=>$po->created_at?->toIso8601String(),'party'=>$po->supplier?->name??'—','totalAmount'=>(float)$po->total_amount,'status'=>$po->status]);
        $sales = SalesOrder::with('customer')->whereDate('date','>=',$from)->whereDate('date','<=',$to)->whereNotIn('status',['CANCELLED'])->orderByDesc('created_at')->limit(10)->get()->map(fn($so)=>['id'=>$so->id,'referenceNumber'=>$so->sales_number,'type'=>'sales','date'=>$so->created_at?->toIso8601String(),'party'=>$so->customer?->name??'—','totalAmount'=>(float)$so->total_amount,'status'=>$so->status]);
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
        $today = Carbon::today()->toDateString();
        return match($period){
            'last7'=>[Carbon::today()->subDays(6)->toDateString(),$today],
            'last30'=>[Carbon::today()->subDays(29)->toDateString(),$today],
            'custom'=>[$request->input('from',$today),$request->input('to',$today)],
            default=>[$today,$today],
        };
    }
}
