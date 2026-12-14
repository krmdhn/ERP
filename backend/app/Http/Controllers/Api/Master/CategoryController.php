<?php
namespace App\Http\Controllers\Api\Master;
use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Category::query();
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(description) LIKE ?', ["%{$sl}%"]));
        }
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->orderBy('name')->paginate($pp);
        return response()->json(['items'=>$data->items(),'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:100','unique:categories,name'],'description'=>['nullable','string','max:500']]);
        return response()->json(['data'=>Category::create($v)],201);
    }

    public function update(Request $request, Category $category): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:100',"unique:categories,name,{$category->id}"],'description'=>['nullable','string','max:500']]);
        $category->update($v);
        return response()->json(['data'=>$category]);
    }
}
