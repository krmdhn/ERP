<?php
namespace App\Http\Controllers\Api\Settings;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

/**
 * User management — only super_admin may access this controller
 * (enforced via `can:users.manage` on the route group).
 *
 * Rules:
 *  - New users are always assigned the `admin` role.
 *  - The super_admin account cannot have its status changed or be deleted.
 *  - The `updateRole` endpoint has been removed; role is always `admin`.
 */
class UserController extends Controller
{
    // ── List ─────────────────────────────────────────────────────────────────

    public function index(Request $request): JsonResponse
    {
        $q = User::with('roles');
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn ($q) => $q
                ->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                ->orWhereRaw('LOWER(email) LIKE ?', ["%{$sl}%"]));
        }
        $pp   = min((int) $request->input('page_size', 10), 50);
        $data = $q->orderBy('name')->paginate($pp);

        return response()->json([
            'items'    => $data->map(fn ($u) => $this->fmt($u)),
            'total'    => $data->total(),
            'page'     => $data->currentPage(),
            'pageSize' => $data->perPage(),
        ]);
    }

    // ── Create admin ─────────────────────────────────────────────────────────

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate([
            'name'     => ['required', 'string', 'max:255'],
            'email'    => ['required', 'email', 'unique:users,email'],
            'password' => ['required', Password::min(8)->mixedCase()->numbers()],
        ]);

        $user = User::create([
            'name'     => $v['name'],
            'email'    => $v['email'],
            'password' => Hash::make($v['password']),
            'status'   => 'active',
        ]);
        $user->assignRole('admin');

        return response()->json(['data' => $this->fmt($user->fresh('roles'))], 201);
    }

    // ── Reset password (super_admin resets another user's password) ──────────

    public function resetPassword(Request $request, User $user): JsonResponse
    {
        if ($user->hasRole('super_admin')) {
            return response()->json(['message' => 'Akun super_admin tidak dapat diubah.'], 403);
        }

        $v = $request->validate([
            'password' => ['required', Password::min(8)->mixedCase()->numbers()],
        ]);

        $user->update(['password' => Hash::make($v['password'])]);

        return response()->json(['data' => $this->fmt($user->fresh('roles'))]);
    }

    // ── Toggle active / inactive ─────────────────────────────────────────────

    public function updateStatus(Request $request, User $user): JsonResponse
    {
        if ($user->hasRole('super_admin')) {
            return response()->json(['message' => 'Akun super_admin tidak dapat diubah.'], 403);
        }

        $v = $request->validate(['status' => ['required', 'in:active,inactive']]);
        $user->update($v);

        return response()->json(['data' => $this->fmt($user->fresh('roles'))]);
    }

    // ── Change own password ──────────────────────────────────────────────────

    public function changePassword(Request $request): JsonResponse
    {
        $v = $request->validate([
            'current_password' => ['required', 'string'],
            'password'         => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()],
        ]);

        $user = $request->user();

        if (! Hash::check($v['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Kata sandi lama tidak sesuai.',
                'errors'  => ['current_password' => ['Kata sandi lama tidak sesuai.']],
            ], 422);
        }

        $user->update(['password' => Hash::make($v['password'])]);

        return response()->json(['message' => 'Kata sandi berhasil diubah.']);
    }

    // ── Formatter ────────────────────────────────────────────────────────────

    private function fmt(User $u): array
    {
        return [
            'id'          => $u->id,
            'name'        => $u->name,
            'email'       => $u->email,
            'role'        => $u->getRoleNames()->first(),
            'permissions' => $u->getAllPermissions()->pluck('name')->values(),
            'status'      => $u->status,
        ];
    }
}
