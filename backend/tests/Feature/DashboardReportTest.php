<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\SalesOrder;
use App\Services\InventoryService;
use App\Services\PurchaseService;
use App\Services\SalesService;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Dashboard + Reports: correct counts and totals after real transactions.
 */
class DashboardReportTest extends TestCase
{
    use InteractsWithTenantData;

    public function test_dashboard_summary_counts(): void
    {
        $product = $this->createProductWithMaster();
        $admin   = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 100.0, 'PO-SEED-1', 'purchase', 100.0, $product->base_unit_id, 1, $admin->id,
        );

        // Create one completed purchase via service
        $supplier = $this->createSupplier();
        $po = app(PurchaseService::class)->create([
            'supplier_id' => $supplier->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id'     => $product->id,
                'unit_id'        => $product->base_unit_id,
                'quantity'       => 1,
                'purchase_price' => 1000,
            ]],
        ], $admin);
        app(PurchaseService::class)->post($po);
        app(PurchaseService::class)->receive($po, $admin);

        // Create one completed sale via service
        $customer = $this->createCustomer();
        $so = app(SalesService::class)->create([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'post'        => true,
            'items'       => [[
                'product_id'   => $product->id,
                'unit_id'      => $product->base_unit_id,
                'quantity'     => 5,
                'selling_price' => 3500,
            ]],
        ], $admin);

        $this->actingAsApi($admin);
        $r = $this->getJson('/api/dashboard/summary');
        $r->assertStatus(200);

        $data = $r->json('data');
        $this->assertSame(1, $data['totalProducts']);
        // 100 seed + 1 received - 5 sold = 96
        $this->assertEqualsWithDelta(96.0, (float) $data['totalAvailableStock'], 0.001);
        $this->assertSame(1, $data['purchasesCount']);
        $this->assertSame(1, $data['salesCount']);
        $this->assertEqualsWithDelta(17500.0, (float) $data['salesTotalAmount'], 0.001);
        $this->assertGreaterThan(0, (float) $data['movementIn']);
    }

    public function test_recent_transactions_lists_both_types(): void
    {
        $product  = $this->createProductWithMaster();
        $supplier = $this->createSupplier();
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 100.0, 'PO-SEED-1', 'purchase', 100.0, $product->base_unit_id, 1, $admin->id,
        );

        app(PurchaseService::class)->create([
            'supplier_id' => $supplier->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id' => $product->id, 'unit_id' => $product->base_unit_id,
                'quantity' => 1, 'purchase_price' => 1000,
            ]],
        ], $admin);
        app(SalesService::class)->create([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'post'        => true,
            'items'       => [[
                'product_id' => $product->id, 'unit_id' => $product->base_unit_id,
                'quantity' => 1, 'selling_price' => 3500,
            ]],
        ], $admin);

        $this->actingAsApi($admin);
        $r = $this->getJson('/api/dashboard/recent-transactions');
        $r->assertStatus(200);
        $types = collect($r->json('data'))->pluck('type')->unique()->values()->all();
        $this->assertContains('purchase', $types);
        $this->assertContains('sales', $types);
    }

    public function test_stock_report_includes_low_flag(): void
    {
        $product = $this->createProductWithMaster(['minimum_stock' => 50]);
        $this->actingAsApi($this->createUser('management'));

        $r = $this->getJson('/api/reports/stock');
        $r->assertStatus(200);
        $row = collect($r->json('data'))->first(fn ($i) => $i['productId'] === $product->id);
        $this->assertSame('low', $row['status']);
    }

    public function test_purchase_report_filters_by_date(): void
    {
        $product  = $this->createProductWithMaster();
        $supplier = $this->createSupplier();
        $admin    = $this->createUser('super_admin', ['email' => 'seeder@test.local']);

        $po = app(PurchaseService::class)->create([
            'supplier_id' => $supplier->id,
            'date'        => '2026-01-15',
            'items'       => [[
                'product_id' => $product->id, 'unit_id' => $product->base_unit_id,
                'quantity' => 3, 'purchase_price' => 2000,
            ]],
        ], $admin);
        app(PurchaseService::class)->post($po);

        $this->actingAsApi($admin);
        // Date range containing the PO date
        $r = $this->getJson('/api/reports/purchases?date_from=2026-01-01&date_to=2026-01-31');
        $r->assertStatus(200);
        $rows = $r->json('data');
        $this->assertGreaterThanOrEqual(1, count($rows));
        $this->assertSame(6000.0, (float) collect($rows)->sum('subtotal'));

        // Date range excluding the PO
        $r = $this->getJson('/api/reports/purchases?date_from=2026-02-01&date_to=2026-02-28');
        $this->assertSame(0, count($r->json('data')));
    }

    public function test_sales_report_only_completed(): void
    {
        $product  = $this->createProductWithMaster();
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 100.0, 'PO-SEED-1', 'purchase', 100.0, $product->base_unit_id, 1, $admin->id,
        );

        // One DRAFT (not in report)
        app(SalesService::class)->create([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id' => $product->id, 'unit_id' => $product->base_unit_id,
                'quantity' => 2, 'selling_price' => 3500,
            ]],
        ], $admin);

        // One COMPLETED (in report)
        app(SalesService::class)->create([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'post'        => true,
            'items'       => [[
                'product_id' => $product->id, 'unit_id' => $product->base_unit_id,
                'quantity' => 1, 'selling_price' => 3500,
            ]],
        ], $admin);

        $this->actingAsApi($admin);
        $r = $this->getJson('/api/reports/sales');
        $r->assertStatus(200);
        $rows = $r->json('data');
        $this->assertSame(1, count($rows), 'Only COMPLETED sales appear in report.');
        $this->assertSame(3500.0, (float) $rows[0]['subtotal']);
    }

    public function test_valuation_report_returns_503(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $r = $this->getJson('/api/reports/valuation');
        $r->assertStatus(503);
    }
}
