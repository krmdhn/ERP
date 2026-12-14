<?php
namespace App\Http\Controllers\Api\Settings;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = User::with('roles');
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(email) LIKE ?', ["%{$sl}%"]));
        }
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->orderBy('name')->paginate($pp);
        return response()->json(['items'=>$data->map(fn($u)=>$this->fmt($u)),'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }

    public function updateRole(Request $request, User $user): JsonResponse
    {
        $v = $request->validate(['role'=>['required','string','exists:roles,name']]);
        $user->syncRoles([$v['role']]);
        return response()->json(['data'=>$this->fmt($user->fresh('roles'))]);
    }

    public function updateStatus(Request $request, User $user): JsonResponse
    {
        $v = $request->validate(['status'=>['required','in:active,inactive']]);
        $user->update($v);
        return response()->json(['data'=>$this->fmt($user->fresh('roles'))]);
    }

    private function fmt(User $u): array
    {
        return ['id'=>$u->id,'name'=>$u->name,'email'=>$u->email,'role'=>$u->getRoleNames()->first(),'permissions'=>$u->getAllPermissions()->pluck('name')->values(),'status'=>$u->status];
    }
}
