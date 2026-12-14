<?php
namespace App\Http\Controllers\Api\Inventory;
use App\Http\Controllers\Controller;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MovementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = StockMovement::with(['product','unit','createdBy'])->orderByDesc('created_at');
        if ($pid = $request->product_id) $q->where('product_id',$pid);
        if ($t = $request->movement_type) $q->where('movement_type',$t);
        if ($ref = $request->reference) {
            $refl = strtolower($ref);
            $q->whereRaw('LOWER(reference_number) LIKE ?', ["%{$refl}%"]);
        }
        if ($from = $request->date_from) $q->whereDate('created_at','>=',$from);
        if ($to = $request->date_to) $q->whereDate('created_at','<=',$to);
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->paginate($pp);
        $items = $data->map(fn($m)=>['id'=>$m->id,'referenceNumber'=>$m->reference_number,'productName'=>$m->product?->name??'—','movementType'=>$m->movement_type,'quantity'=>(float)$m->quantity,'unit'=>$m->unit?->abbreviation??'?','quantityBase'=>(float)$m->quantity_base,'createdAt'=>$m->created_at?->toIso8601String(),'createdBy'=>$m->createdBy?->name??'—','description'=>$m->description??$m->reference_number]);
        return response()->json(['items'=>$items,'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }
}
