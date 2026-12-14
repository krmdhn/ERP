<?php
namespace App\Http\Controllers\Api\Inventory;
use App\Http\Controllers\Controller;
use App\Models\StockAdjustment;
use App\Models\StockBalance;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdjustmentController extends Controller
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function index(Request $request): JsonResponse
    {
        $q = StockAdjustment::with(['product','requestedBy','reviewedBy'])->orderByDesc('created_at');
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->whereRaw('LOWER(reason) LIKE ?', ["%{$sl}%"]);
        }
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->paginate($pp);
        return response()->json(['items'=>$data->map(fn($a)=>$this->fmt($a)),'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate(['product_id'=>['required','exists:products,id'],'physical_count'=>['required','numeric','min:0'],'reason'=>['required','string','max:500'],'description'=>['nullable','string']]);
        $current = StockBalance::firstOrCreate(['product_id'=>$v['product_id']],['quantity_base'=>0]);
        $adj = StockAdjustment::create(['product_id'=>$v['product_id'],'current_system_stock'=>$current->quantity_base,'physical_count'=>$v['physical_count'],'difference'=>$v['physical_count']-(float)$current->quantity_base,'reason'=>$v['reason'],'description'=>$v['description']??null,'status'=>'pending','requested_by'=>$request->user()->id]);
        return response()->json(['data'=>$this->fmt($adj->load('product','requestedBy'))],201);
    }

    public function approve(Request $request, StockAdjustment $adjustment): JsonResponse
    {
        if ($adjustment->status !== 'pending') abort(422,'Penyesuaian sudah diproses.');
        if ($adjustment->requested_by === $request->user()->id) abort(422,'Anda tidak dapat menyetujui pengajuan sendiri.');
        DB::transaction(function() use ($adjustment,$request){
            $this->inventory->applyAdjustment($adjustment,$request->user());
            $adjustment->update(['status'=>'approved','reviewed_by'=>$request->user()->id,'reviewed_at'=>now()]);
        });
        return response()->json(['data'=>$this->fmt($adjustment->fresh('product','requestedBy','reviewedBy'))]);
    }

    public function reject(Request $request, StockAdjustment $adjustment): JsonResponse
    {
        if ($adjustment->status !== 'pending') abort(422,'Penyesuaian sudah diproses.');
        if ($adjustment->requested_by === $request->user()->id) abort(422,'Anda tidak dapat memproses pengajuan sendiri.');
        $adjustment->update(['status'=>'rejected','reviewed_by'=>$request->user()->id,'reviewed_at'=>now()]);
        return response()->json(['data'=>$this->fmt($adjustment->fresh('requestedBy','reviewedBy'))]);
    }

    private function fmt(StockAdjustment $a): array
    {
        return ['id'=>$a->id,'productId'=>$a->product_id,'currentSystemStock'=>(float)$a->current_system_stock,'physicalCount'=>(float)$a->physical_count,'difference'=>(float)$a->difference,'reason'=>$a->reason,'description'=>$a->description,'status'=>$a->status,'requestedBy'=>$a->requestedBy?->name??'—','reviewedBy'=>$a->reviewedBy?->name,'createdAt'=>$a->created_at?->toIso8601String()];
    }
}
