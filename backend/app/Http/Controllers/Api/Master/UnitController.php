<?php
namespace App\Http\Controllers\Api\Master;
use App\Http\Controllers\Controller;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UnitController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Unit::query();
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(abbreviation) LIKE ?', ["%{$sl}%"]));
        }
        return response()->json(['data'=>$q->orderBy('name')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:100'],'abbreviation'=>['required','string','max:20','unique:units,abbreviation']]);
        return response()->json(['data'=>Unit::create($v)],201);
    }

    public function update(Request $request, Unit $unit): JsonResponse
    {
        $v = $request->validate(['name'=>['required','string','max:100'],'abbreviation'=>['required','string','max:20',"unique:units,abbreviation,{$unit->id}"]]);
        $unit->update($v);
        return response()->json(['data'=>$unit]);
    }
}
