<?php
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Dashboard\DashboardController;
use App\Http\Controllers\Api\Integration\GoogleSheetsController;
use App\Http\Controllers\Api\Inventory\AdjustmentController;
use App\Http\Controllers\Api\Inventory\MovementController;
use App\Http\Controllers\Api\Inventory\StockController;
use App\Http\Controllers\Api\Master\CategoryController;
use App\Http\Controllers\Api\Master\CustomerController;
use App\Http\Controllers\Api\Master\ProductController;
use App\Http\Controllers\Api\Master\SupplierController;
use App\Http\Controllers\Api\Master\UnitController;
use App\Http\Controllers\Api\Purchase\PurchaseOrderController;
use App\Http\Controllers\Api\Report\ReportController;
use App\Http\Controllers\Api\Sales\SalesOrderController;
use App\Http\Controllers\Api\Settings\UserController;
use Illuminate\Support\Facades\Route;

// Public: CSRF cookie (Sanctum SPA — standard endpoint)
Route::get('/sanctum/csrf-cookie', [\Laravel\Sanctum\Http\Controllers\CsrfCookieController::class, 'show']);

// Auth — login route lives in routes/login.php (own throttle:auth, no api group)

Route::middleware('auth:sanctum')->group(function () {

    // ── Auth ────────────────────────────────────────────────────────────────
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // ── Dashboard ────────────────────────────────────────────────────────────
    // All authenticated users with dashboard.view may access.
    Route::middleware('can:dashboard.view')->group(function () {
        Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
        Route::get('/dashboard/recent-transactions', [DashboardController::class, 'recentTransactions']);
        Route::get('/dashboard/low-stock', [DashboardController::class, 'lowStock']);
    });

    // ── Master Data — Read ───────────────────────────────────────────────────
    // products.view covers read-only access to all master lists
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

    // ── Master Data — Manage ─────────────────────────────────────────────────
    Route::middleware('can:products.manage')->group(function () {
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{product}', [ProductController::class, 'update']);
        Route::patch('/products/{product}/status', [ProductController::class, 'setStatus']);
    });

    // ── Inventory ────────────────────────────────────────────────────────────
    Route::middleware('can:inventory.view')->group(function () {
        Route::get('/inventory/stock', [StockController::class, 'index']);
        Route::get('/inventory/movements', [MovementController::class, 'index']);
        Route::get('/inventory/adjustments', [AdjustmentController::class, 'index']);
    });

    Route::middleware('can:inventory.adjust.request')->group(function () {
        Route::post('/inventory/adjustments', [AdjustmentController::class, 'store']);
    });

    Route::middleware('can:inventory.adjust.approve')->group(function () {
        Route::post('/inventory/adjustments/{adjustment}/approve', [AdjustmentController::class, 'approve']);
        Route::post('/inventory/adjustments/{adjustment}/reject', [AdjustmentController::class, 'reject']);
    });

    // ── Purchases ────────────────────────────────────────────────────────────
    Route::middleware('can:purchases.view')->group(function () {
        Route::get('/purchases', [PurchaseOrderController::class, 'index']);
        Route::get('/purchases/{purchaseOrder}', [PurchaseOrderController::class, 'show']);
    });

    Route::middleware('can:purchases.manage')->group(function () {
        Route::post('/purchases', [PurchaseOrderController::class, 'store']);
        Route::post('/purchases/{purchaseOrder}/post', [PurchaseOrderController::class, 'post']);
        Route::post('/purchases/{purchaseOrder}/receive', [PurchaseOrderController::class, 'receive']);
        Route::post('/purchases/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel']);
    });

    // ── Sales ────────────────────────────────────────────────────────────────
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

    // ── Reports ──────────────────────────────────────────────────────────────
    Route::middleware('can:reports.view')->group(function () {
        Route::get('/reports/stock', [ReportController::class, 'stock']);
        Route::get('/reports/purchases', [ReportController::class, 'purchases']);
        Route::get('/reports/sales', [ReportController::class, 'sales']);
        Route::get('/reports/valuation', [ReportController::class, 'valuation']);
    });

    // ── Google Sheets integration ────────────────────────────────────────────
    Route::middleware('can:integrations.manage')->group(function () {
        Route::get('/integrations/google-sheets/status', [GoogleSheetsController::class, 'status']);
        Route::post('/integrations/google-sheets/sync', [GoogleSheetsController::class, 'syncNow']);
        Route::post('/integrations/google-sheets/retry/{id}', [GoogleSheetsController::class, 'retry']);
    });

    // ── Settings — user management ───────────────────────────────────────────
    Route::middleware('can:users.manage')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::patch('/users/{user}/role', [UserController::class, 'updateRole']);
        Route::patch('/users/{user}/status', [UserController::class, 'updateStatus']);
    });
});
