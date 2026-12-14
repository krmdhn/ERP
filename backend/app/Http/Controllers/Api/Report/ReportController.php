<?php
namespace App\Http\Controllers\Api\Report;
use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\SalesOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function stock(Request $request): JsonResponse
    {
        $items = Product::with(['category','baseUnit','stockBalance'])
            ->when($request->category_id,fn($q)=>$q->where('category_id',$request->category_id))
            ->when($request->product_id,fn($q)=>$q->where('id',$request->product_id))
            ->orderBy('name')->get()
            ->map(function($p){
                $a=(float)($p->stockBalance?->quantity_base??0);
                return ['productId'=>$p->id,'sku'=>$p->sku,'name'=>$p->name,'categoryId'=>$p->category_id,'categoryName'=>$p->category?->name??'—','availableStock'=>$a,'baseUnit'=>$p->baseUnit?->abbreviation??'?','minimumStock'=>$p->minimum_stock,'status'=>$a<=$p->minimum_stock?'low':'normal'];
            });
        return response()->json(['data'=>$items]);
    }

    public function purchases(Request $request): JsonResponse
    {
        $rows = PurchaseOrder::with(['supplier','items.product','items.unit'])
            ->whereNotIn('status',['DRAFT','CANCELLED'])
            ->when($request->date_from,fn($q)=>$q->whereDate('date','>=',$request->date_from))
            ->when($request->date_to,fn($q)=>$q->whereDate('date','<=',$request->date_to))
            ->when($request->supplier_id,fn($q)=>$q->where('supplier_id',$request->supplier_id))
            ->orderByDesc('date')->get()
            ->flatMap(function($po) use ($request){
                return $po->items
                    ->when($request->product_id,fn($c)=>$c->where('product_id',$request->product_id))
                    ->when($request->category_id,fn($c)=>$c->filter(fn($i)=>$i->product?->category_id==$request->category_id))
                    ->map(fn($i)=>['date'=>$po->date?->toDateString(),'purchaseNumber'=>$po->purchase_number,'supplierName'=>$po->supplier?->name??'—','productName'=>$i->product?->name??'—','quantity'=>(float)$i->quantity,'unit'=>$i->unit?->abbreviation??'?','purchasePrice'=>(float)$i->purchase_price,'subtotal'=>(float)$i->subtotal]);
            });
        return response()->json(['data'=>$rows->values()]);
    }

    public function sales(Request $request): JsonResponse
    {
        $rows = SalesOrder::with(['customer','items.product','items.unit'])
            ->where('status','COMPLETED')
            ->when($request->date_from,fn($q)=>$q->whereDate('date','>=',$request->date_from))
            ->when($request->date_to,fn($q)=>$q->whereDate('date','<=',$request->date_to))
            ->when($request->customer_id,fn($q)=>$q->where('customer_id',$request->customer_id))
            ->orderByDesc('date')->get()
            ->flatMap(function($so) use ($request){
                return $so->items
                    ->when($request->product_id,fn($c)=>$c->where('product_id',$request->product_id))
                    ->when($request->category_id,fn($c)=>$c->filter(fn($i)=>$i->product?->category_id==$request->category_id))
                    ->map(fn($i)=>['date'=>$so->date?->toDateString(),'salesNumber'=>$so->sales_number,'customerName'=>$so->customer?->name??'—','productName'=>$i->product?->name??'—','quantity'=>(float)$i->quantity,'unit'=>$i->unit?->abbreviation??'?','sellingPrice'=>(float)$i->selling_price,'subtotal'=>(float)$i->subtotal]);
            });
        return response()->json(['data'=>$rows->values()]);
    }

    public function valuation(): JsonResponse
    {
        // PRD 13.1 / decision 2B — blocked until costing method approved
        return response()->json(['message'=>'Penilaian persediaan belum dikonfigurasi. Metode costing belum disetujui (PRD 13.1).'],503);
    }
}
