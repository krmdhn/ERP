<?php

use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Finance\ExpenseController;
use App\Http\Controllers\Api\Dashboard\DashboardController;
use App\Http\Controllers\Api\Inventory\AdjustmentController;
use App\Http\Controllers\Api\Inventory\MarketTransferController;
use App\Http\Controllers\Api\Inventory\MovementController;
use App\Http\Controllers\Api\Inventory\StockController;
use App\Http\Controllers\Api\Inventory\StockInController;
use App\Http\Controllers\Api\Master\CategoryController;
use App\Http\Controllers\Api\Master\CustomerController;
use App\Http\Controllers\Api\Master\ProductController;
use App\Http\Controllers\Api\Master\SupplierController;
use App\Http\Controllers\Api\Master\UnitController;
use App\Http\Controllers\Api\Report\ReportController;
use App\Http\Controllers\Api\Sales\SalesOrderController;
use App\Http\Controllers\Api\Settings\UserController;
use Illuminate\Support\Facades\Route;

// Public: CSRF cookie (Sanctum SPA — standard endpoint)
Route::get('/sanctum/csrf-cookie', [\Laravel\Sanctum\Http\Controllers\CsrfCookieController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {

    // ── Auth ─────────────────────────────────────────────────────────────────
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // ── Dashboard ─────────────────────────────────────────────────────────────
    Route::middleware('can:dashboard.view')->group(function () {
        Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
        Route::get('/dashboard/recent-transactions', [DashboardController::class, 'recentTransactions']);
        Route::get('/dashboard/low-stock', [DashboardController::class, 'lowStock']);
        Route::get('/dashboard/market-stock', [DashboardController::class, 'marketStock']);
    });

    // ── Master Data — Read ────────────────────────────────────────────────────
    Route::middleware('can:products.view')->group(function () {
        Route::get('/products', [ProductController::class, 'index']);
        Route::get('/products/{product}', [ProductController::class, 'show']);
    });

    Route::middleware('can:categories.view')->group(function () {
        Route::get('/categories', [CategoryController::class, 'index']);
    });
    Route::middleware('can:categories.manage')->group(function () {
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
    });

    Route::middleware('can:units.view')->group(function () {
        Route::get('/units', [UnitController::class, 'index']);
    });
    Route::middleware('can:units.manage')->group(function () {
        Route::post('/units', [UnitController::class, 'store']);
        Route::put('/units/{unit}', [UnitController::class, 'update']);
    });

    Route::middleware('can:suppliers.view')->group(function () {
        Route::get('/suppliers', [SupplierController::class, 'index']);
    });
    Route::middleware('can:suppliers.manage')->group(function () {
        Route::post('/suppliers', [SupplierController::class, 'store']);
        Route::put('/suppliers/{supplier}', [SupplierController::class, 'update']);
    });

    Route::middleware('can:customers.view')->group(function () {
        Route::get('/customers', [CustomerController::class, 'index']);
    });
    Route::middleware('can:customers.manage')->group(function () {
        Route::post('/customers', [CustomerController::class, 'store']);
        Route::put('/customers/{customer}', [CustomerController::class, 'update']);
    });

    // ── Master Data — Manage ──────────────────────────────────────────────────
    Route::middleware('can:products.manage')->group(function () {
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{product}', [ProductController::class, 'update']);
        Route::delete('/products/{product}', [ProductController::class, 'destroy']);
        Route::patch('/products/{product}/status', [ProductController::class, 'setStatus']);
    });

    // ── Inventory ─────────────────────────────────────────────────────────────
    Route::middleware('can:inventory.view')->group(function () {
        Route::get('/inventory/stock', [StockController::class, 'index']);
        Route::get('/inventory/movements', [MovementController::class, 'index']);
        Route::get('/inventory/adjustments', [AdjustmentController::class, 'index']);
    });

    Route::middleware('can:inventory.adjust.approve')->group(function () {
        Route::post('/inventory/stock-in', [StockInController::class, 'store']);
        Route::post('/inventory/adjustments', [AdjustmentController::class, 'store']);
        Route::post('/inventory/market', [MarketTransferController::class, 'store']);
    });

    // ── Sales ─────────────────────────────────────────────────────────────────
    Route::middleware('can:sales.view')->group(function () {
        Route::get('/sales', [SalesOrderController::class, 'index']);
        Route::get('/sales/{salesOrder}', [SalesOrderController::class, 'show']);
    });

    Route::middleware('can:sales.manage')->group(function () {
        Route::post('/sales', [SalesOrderController::class, 'store']);
        Route::post('/sales/{salesOrder}/post', [SalesOrderController::class, 'post']);
        Route::post('/sales/{salesOrder}/cancel', [SalesOrderController::class, 'cancel']);
    });

    Route::middleware('can:sales.invoice')->group(function () {
        Route::get('/sales/{salesOrder}/invoice', [SalesOrderController::class, 'invoice']);
    });

    // ── Reports (stock, movements, sales) ─────────────────────────────────────
    Route::middleware('can:reports.view')->group(function () {
        Route::get('/reports/stock',     [ReportController::class, 'stock']);
        Route::get('/reports/movements', [ReportController::class, 'movements']);
        Route::get('/reports/sales',     [ReportController::class, 'sales']);
        Route::get('/reports/profit',    [ReportController::class, 'profit']);
        Route::get('/reports/{report}/export', [ReportController::class, 'export']);
    });

    // ── Finance: Expense Categories & Expenses ────────────────────────────────
    Route::middleware('can:finance.view')->group(function () {
        Route::get('/expense-categories',          [ExpenseController::class, 'indexCategories']);
        Route::post('/expense-categories',         [ExpenseController::class, 'storeCategory']);
        Route::get('/expenses',                    [ExpenseController::class, 'index']);
        Route::post('/expenses',                   [ExpenseController::class, 'store']);
        Route::put('/expenses/{expense}',          [ExpenseController::class, 'update']);
        Route::delete('/expenses/{expense}',       [ExpenseController::class, 'destroy']);
    });

    // ── Settings — user management (super_admin only) ─────────────────────────
    Route::middleware('can:users.manage')->group(function () {
        Route::get('/users',                   [UserController::class, 'index']);
        Route::post('/users',                  [UserController::class, 'store']);
        Route::patch('/users/{user}/password', [UserController::class, 'resetPassword']);
        Route::patch('/users/{user}/status',   [UserController::class, 'updateStatus']);
    });

    Route::post('/auth/change-password', [UserController::class, 'changePassword']);
});
