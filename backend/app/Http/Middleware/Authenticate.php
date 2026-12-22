<?php

namespace App\Http\Middleware;

use Illuminate\Auth\Middleware\Authenticate as Middleware;
use Illuminate\Http\Request;

class Authenticate extends Middleware
{
    /**
     * For all /api/* routes we return null (JSON 401), never redirect,
     * regardless of Accept header — SPA fetch requests may not set it.
     */
    protected function redirectTo(Request $request): ?string
    {
        if ($request->is('api/*') || $request->expectsJson()) {
            return null;
        }
        return route('login');
    }

    /**
     * Reject inactive users even if Sanctum's session/token is still valid.
     * Returns 401 so the frontend session handler logs the user out cleanly.
     */
    protected function authenticate($request, array $guards): void
    {
        parent::authenticate($request, $guards);

        $user = $request->user();
        if ($user && $user->status === 'inactive') {
            $this->unauthenticated($request, $guards);
        }
    }
}
