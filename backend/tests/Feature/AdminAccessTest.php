<?php

namespace Tests\Feature;

use App\Models\SalesOrder;
use App\Services\InventoryService;
use App\Services\SalesService;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Admin role access restrictions (admin = no finance.view).
 */
class AdminAccessTest extends TestCase
{
    use InteractsWithTenantData;

    // ── 1. SalesOrderController ───────────────────────────────────────────────

    public function test_admin_store_no_location_defaults_to_pasar(): void
    {
        $product  = $this->createProductWithMaster();
        $superadmin = $this->createUser('super_admin', ['email' => 'sa@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 10.0, 'PO-SEED-1', 'purchase', 10.0, $product->base_unit_id, 1, $superadmin->id,
            unitCostPcs: '1000',
        );
        // move some stock to market
        \Illuminate\Support\Facades\DB::transaction(function () use ($product, $superadmin) {
            app(InventoryService::class)->transfer(
                $product->id, 10.0, 'out', 'PSR-TEST-001',
                $product->base_unit_id, 10.0, 1.0, $superadmin->id,
            );
        });

        $this->actingAsApi($this->createUser('admin'));

        $r = $this->postJson('/api/sales', [
            'date'  => now()->toDateString(),
            'items' => [['product_id' => $product->id, 'unit_id' => $product->base_unit_id, 'quantity' => 1]],
        ]);
        $r->assertStatus(201);
        $this->assertSame('pasar', $r->json('data.location'));
    }

    public function test_admin_store_gudang_location_returns_403(): void
    {
        $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->postJson('/api/sales', [
            'date'     => now()->toDateString(),
            'location' => 'gudang',
            'items'    => [['product_id' => 1, 'unit_id' => 1, 'quantity' => 1]],
        ]);
        $r->assertStatus(403);
    }

    public function test_admin_index_only_sees_pasar_sales(): void
    {
        $product  = $this->createProductWithMaster();
        $superadmin = $this->createUser('super_admin', ['email' => 'sa2@test.local']);
        $customer = $this->createCustomer();

        app(InventoryService::class)->increaseStock(
            $product->id, 50.0, 'PO-SEED-2', 'purchase', 50.0, $product->base_unit_id, 1, $superadmin->id,
            unitCostPcs: '1000',
        );

        // gudang sale
        app(SalesService::class)->create([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'location'    => 'gudang',
            'items'       => [['product_id' => $product->id, 'unit_id' => $product->base_unit_id, 'quantity' => 1]],
        ], $superadmin);

        // pasar sale
        \Illuminate\Support\Facades\DB::transaction(function () use ($product, $superadmin) {
            app(InventoryService::class)->transfer(
                $product->id, 10.0, 'out', 'PSR-TEST-002',
                $product->base_unit_id, 10.0, 1.0, $superadmin->id,
            );
        });
        app(SalesService::class)->create([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'location'    => 'pasar',
            'items'       => [['product_id' => $product->id, 'unit_id' => $product->base_unit_id, 'quantity' => 1]],
        ], $superadmin);

        $this->actingAsApi($this->createUser('admin'));
        $r = $this->getJson('/api/sales');
        $r->assertStatus(200);
        $locs = collect($r->json('items'))->pluck('location')->unique()->values()->all();
        $this->assertNotContains('gudang', $locs);
        $this->assertContains('pasar', $locs);
    }

    public function test_admin_cannot_show_gudang_order(): void
    {
        $product  = $this->createProductWithMaster();
        $superadmin = $this->createUser('super_admin', ['email' => 'sa3@test.local']);
        $customer = $this->createCustomer();
        app(InventoryService::class)->increaseStock(
            $product->id, 10.0, 'PO-SEED-3', 'purchase', 10.0, $product->base_unit_id, 1, $superadmin->id,
        );
        $so = app(SalesService::class)->create([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'location'    => 'gudang',
            'items'       => [['product_id' => $product->id, 'unit_id' => $product->base_unit_id, 'quantity' => 1]],
        ], $superadmin);

        $this->actingAsApi($this->createUser('admin'));
        $this->getJson("/api/sales/{$so->id}")->assertStatus(403);
    }

    // ── 2. StockController ────────────────────────────────────────────────────

    public function test_admin_stock_has_market_stock_no_available_stock(): void
    {
        $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->getJson('/api/inventory/stock');
        $r->assertStatus(200);
        $item = $r->json('items.0');
        $this->assertArrayHasKey('marketStock', $item);
        $this->assertArrayNotHasKey('availableStock', $item);
        $this->assertArrayNotHasKey('avgCost', $item);
    }

    // ── 3. MovementController + AdjustmentController ─────────────────────────

    public function test_admin_movements_only_pasar(): void
    {
        $product    = $this->createProductWithMaster();
        $superadmin = $this->createUser('super_admin', ['email' => 'sa4@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 10.0, 'PO-SEED-4', 'purchase', 10.0, $product->base_unit_id, 1, $superadmin->id,
        );

        $this->actingAsApi($this->createUser('admin'));
        $r = $this->getJson('/api/inventory/movements');
        $r->assertStatus(200);
        // gudang IN movement must not appear
        foreach ($r->json('items') as $m) {
            $this->assertSame('pasar', $m['location']);
        }
    }

    public function test_admin_adjustments_index_403(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/inventory/adjustments')->assertStatus(403);
    }

    // ── 4. ProductController ──────────────────────────────────────────────────

    public function test_admin_product_index_uses_market_stock(): void
    {
        $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->getJson('/api/products');
        $r->assertStatus(200);
        // availableStock returns market stock (0 since no transfer), no costPrice
        $item = $r->json('items.0');
        $this->assertArrayHasKey('availableStock', $item); // field exists but = market stock
        $this->assertSame(0.0, (float) $item['availableStock']);
        $this->assertArrayNotHasKey('costPrice', $item);
    }

    public function test_admin_product_show_no_cost_price_and_pasar_stock(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->getJson("/api/products/{$product->id}");
        $r->assertStatus(200);
        $this->assertArrayNotHasKey('costPrice', $r->json('data.product'));
        $this->assertSame(0.0, (float) $r->json('data.stock'));
        // prices only sale
        foreach ($r->json('data.prices') as $p) {
            $this->assertSame('sale', $p['priceType']);
        }
    }

    // ── 5. DashboardController ────────────────────────────────────────────────

    public function test_admin_dashboard_summary_forced_pasar(): void
    {
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->getJson('/api/dashboard/summary');
        $r->assertStatus(200);
        $this->assertSame('pasar', $r->json('data.location'));
    }

    public function test_admin_dashboard_summary_ignores_gudang_param(): void
    {
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->getJson('/api/dashboard/summary?location=gudang');
        $r->assertStatus(200);
        $this->assertSame('pasar', $r->json('data.location'));
    }

    public function test_admin_low_stock_403(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/dashboard/low-stock')->assertStatus(403);
    }

    // ── 6. ReportController ───────────────────────────────────────────────────

    public function test_admin_stock_report_no_available_stock_field(): void
    {
        $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->getJson('/api/reports/stock');
        $r->assertStatus(200);
        if (count($r->json('data')) > 0) {
            $row = $r->json('data.0');
            $this->assertArrayNotHasKey('availableStock', $row);
            $this->assertArrayHasKey('marketStock', $row);
        }
    }

    public function test_admin_sales_report_only_pasar(): void
    {
        $product    = $this->createProductWithMaster();
        $superadmin = $this->createUser('super_admin', ['email' => 'sa5@test.local']);
        $customer   = $this->createCustomer();

        app(InventoryService::class)->increaseStock(
            $product->id, 50.0, 'PO-SEED-5', 'purchase', 50.0, $product->base_unit_id, 1, $superadmin->id,
            unitCostPcs: '1000',
        );

        // completed gudang sale
        app(SalesService::class)->create([
            'customer_id' => $customer->id, 'date' => now()->toDateString(),
            'location' => 'gudang', 'post' => true,
            'items' => [['product_id' => $product->id, 'unit_id' => $product->base_unit_id, 'quantity' => 1]],
        ], $superadmin);

        // completed pasar sale
        \Illuminate\Support\Facades\DB::transaction(function () use ($product, $superadmin) {
            app(InventoryService::class)->transfer(
                $product->id, 10.0, 'out', 'PSR-TEST-003',
                $product->base_unit_id, 10.0, 1.0, $superadmin->id,
            );
        });
        app(SalesService::class)->create([
            'customer_id' => $customer->id, 'date' => now()->toDateString(),
            'location' => 'pasar', 'post' => true,
            'items' => [['product_id' => $product->id, 'unit_id' => $product->base_unit_id, 'quantity' => 1]],
        ], $superadmin);

        $this->actingAsApi($this->createUser('admin'));
        $r = $this->getJson('/api/reports/sales');
        $r->assertStatus(200);
        $this->assertSame(1, count($r->json('data')));
        $this->assertSame('pasar', $r->json('data.0.location'));
    }
}
