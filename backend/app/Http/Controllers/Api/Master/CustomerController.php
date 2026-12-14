<?php
namespace App\Http\Controllers\Api\Master;
use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Customer::query();
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(phone) LIKE ?', ["%{$sl}%"]));
        }
        if ($st = $request->status) $q->where('status',$st);
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->orderBy('name')->paginate($pp);
        return response()->json(['items'=>$data->items(),'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:200'],'phone'=>['nullable','string','max:30'],'address'=>['nullable','string'],'status'=>['required','in:active,inactive']]);
        return response()->json(['data'=>Customer::create($v)],201);
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:200'],'phone'=>['nullable','string','max:30'],'address'=>['nullable','string'],'status'=>['required','in:active,inactive']]);
        $customer->update($v);
        return response()->json(['data'=>$customer]);
    }
}
