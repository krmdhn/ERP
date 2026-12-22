<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Support\Providers\RouteServiceProvider as ServiceProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;

class RouteServiceProvider extends ServiceProvider
{
    /**
     * The path to your application's "home" route.
     *
     * Typically, users are redirected here after authentication.
     *
     * @var string
     */
    public const HOME = '/home';

    /**
     * Define your route model bindings, pattern filters, and other route configuration.
     */
    public function boot(): void
    {
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        // BUG-011: Login rate limiter — 10 attempts per minute per IP+email combo.
        // Using both IP and normalized email to prevent targeted account attacks.
        RateLimiter::for('auth', function (Request $request) {
            $key = $request->ip() . '|' . strtolower((string) $request->input('email', ''));
            return Limit::perMinute(10)->by($key);
        });

        $this->routes(function () {
            Route::middleware('api')
                ->prefix('api')
                ->group(base_path('routes/api.php'));

            // Login route needs its own throttling (throttle:auth) without the
            // generic api limiter stacking headers — registered without 'api' group.
            Route::middleware([
                    \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
                    'throttle:auth',
                ])
                ->prefix('api')
                ->group(base_path('routes/login.php'));

            Route::middleware('web')
                ->group(base_path('routes/web.php'));
        });
    }
}
