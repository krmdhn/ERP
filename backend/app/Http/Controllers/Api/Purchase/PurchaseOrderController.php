<?php
namespace App\Http\Controllers\Api\Purchase;
use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Services\PurchaseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PurchaseOrderController extends Controller
{
    public function __construct(private readonly PurchaseService $service) {}

    public function index(Request $request): JsonResponse
    {
        $q = PurchaseOrder::with(['supplier','createdBy'])->withCount('items')->orderByDesc('date');
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->whereRaw('LOWER(purchase_number) LIKE ?', ["%{$sl}%"]);
        }
        if ($st = $request->status) $q->where('status',$st);
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->paginate($pp);
        return response()->json(['items'=>$data->map(fn($po)=>$this->fmtList($po)),'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }

    public function show(PurchaseOrder $purchaseOrder): JsonResponse
    {
        $purchaseOrder->load(['supplier','createdBy','items.product','items.unit']);
        return response()->json(['data'=>$this->fmtDetail($purchaseOrder)]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate(['supplier_id'=>['required','exists:suppliers,id'],'date'=>['required','date'],'supplier_invoice_number'=>['nullable','string','max:100'],'notes'=>['nullable','string'],'post'=>['boolean'],'items'=>['required','array','min:1'],'items.*.product_id'=>['required','exists:products,id'],'items.*.unit_id'=>['required','exists:units,id'],'items.*.quantity'=>['required','numeric','min:0.0001'],'items.*.purchase_price'=>['required','numeric','min:0']]);
        $po = $this->service->create($v,$request->user());
        return response()->json(['data'=>$this->fmtDetail($po)],201);
    }

    public function post(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        return response()->json(['data'=>$this->fmtDetail($this->service->post($purchaseOrder))]);
    }

    public function receive(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        return response()->json(['data'=>$this->fmtDetail($this->service->receive($purchaseOrder,$request->user()))]);
    }

    public function cancel(PurchaseOrder $purchaseOrder): JsonResponse
    {
        return response()->json(['data'=>$this->fmtDetail($this->service->cancel($purchaseOrder))]);
    }

    private function fmtList(PurchaseOrder $po): array
    {
        return ['id'=>$po->id,'purchaseNumber'=>$po->purchase_number,'date'=>$po->date?->toDateString(),'supplierName'=>$po->supplier?->name??'—','totalItems'=>$po->items_count??0,'totalAmount'=>(float)$po->total_amount,'status'=>$po->status,'createdBy'=>$po->createdBy?->name??'—'];
    }

    private function fmtDetail(PurchaseOrder $po): array
    {
        return ['id'=>$po->id,'purchaseNumber'=>$po->purchase_number,'supplierId'=>$po->supplier_id,'supplierName'=>$po->supplier?->name??'—','date'=>$po->date?->toDateString(),'supplierInvoiceNumber'=>$po->supplier_invoice_number,'notes'=>$po->notes,'status'=>$po->status,'totalAmount'=>(float)$po->total_amount,'createdBy'=>$po->createdBy?->name??'—','items'=>$po->items->map(fn($i)=>['productId'=>$i->product_id,'productName'=>$i->product?->name??'—','unitId'=>$i->unit_id,'unit'=>$i->unit?->abbreviation??'?','conversionFactor'=>(float)$i->conversion_factor,'quantity'=>(float)$i->quantity,'purchasePrice'=>(float)$i->purchase_price,'subtotal'=>(float)$i->subtotal])];
    }
}
