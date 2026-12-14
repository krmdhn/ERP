<?php

use App\Http\Controllers\Api\Auth\AuthController;
use Illuminate\Support\Facades\Route;

// Login route — throttled by named 'auth' limiter only (RouteServiceProvider).
// Kept separate from the 'api' middleware group to avoid stacked throttle
// headers that suppress the Retry-After response.
Route::post('/auth/login', [AuthController::class, 'login']);
