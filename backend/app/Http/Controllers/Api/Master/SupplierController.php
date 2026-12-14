<?php
namespace App\Http\Controllers\Api\Master;
use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Supplier::query();
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(contact_person) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(phone) LIKE ?', ["%{$sl}%"]));
        }
        if ($st = $request->status) $q->where('status',$st);
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->orderBy('name')->paginate($pp);
        return response()->json(['items'=>$data->items(),'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:200'],'contact_person'=>['nullable','string','max:200'],'phone'=>['nullable','string','max:30'],'address'=>['nullable','string'],'status'=>['required','in:active,inactive']]);
        return response()->json(['data'=>Supplier::create($v)],201);
    }

    public function update(Request $request, Supplier $supplier): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:200'],'contact_person'=>['nullable','string','max:200'],'phone'=>['nullable','string','max:30'],'address'=>['nullable','string'],'status'=>['required','in:active,inactive']]);
        $supplier->update($v);
        return response()->json(['data'=>$supplier]);
    }
}
