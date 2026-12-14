<?php
namespace App\Http\Controllers\Api\Auth;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $creds = $request->validate([
            'email'    => ['required','email'],
            'password' => ['required','string'],
        ]);
        if (!Auth::attempt($creds)) {
            throw ValidationException::withMessages(['email' => ['Email atau kata sandi salah.']]);
        }
        $user = Auth::user();
        if ($user->status !== 'active') {
            Auth::logout();
            throw ValidationException::withMessages(['email' => ['Akun tidak aktif. Hubungi administrator.']]);
        }
        // Regenerate session only when a session store is available
        // (Sanctum SPA stateful requests have one; pure API token requests do not).
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }
        return response()->json(['data' => $this->userData($user)]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->userData($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }
        return response()->json(['message' => 'Berhasil keluar.']);
    }

    private function userData($user): array
    {
        return [
            'id'          => $user->id,
            'name'        => $user->name,
            'email'       => $user->email,
            'role'        => $user->getRoleNames()->first(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            'status'      => $user->status,
        ];
    }
}
