<?php

namespace Tests\Feature;

use App\Models\ProductPrice;
use App\Models\SalesOrder;
use App\Models\SalesOrderItem;
use App\Services\InventoryService;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Task §2: Backend price authority for sales.
 * Task §3: Decimal precision (BCMath).
 */
class SalesPriceAuthorityTest extends TestCase
{
    use InteractsWithTenantData;

    // ── Helper: add stock so posting works ─────────────────────────────────

    private function addStock(int $productId, float $qty, int $userId): void
    {
        app(InventoryService::class)->increaseStock(
            $productId, $qty, 'PO-SEED-0001', 'purchase', $qty,
            \App\Models\Product::find($productId)->base_unit_id, 1, $userId,
        );
    }

    // ── 1. Price resolved from backend, not from request ───────────────────

    public function test_selling_price_resolved_from_master_not_request(): void
    {
        $product  = $this->createProductWithMaster(); // creates pcs unit + 3500 sale price
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seed@test.local']);
        $this->addStock($product->id, 100, $admin->id);

        $this->actingAsApi($this->createUser('staff_penjualan'));

        // Send request WITHOUT selling_price — backend must resolve from master
        $r = $this->postJson('/api/sales', [
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id' => $product->id,
                'unit_id'    => $product->base_unit_id,
                'quantity'   => 5,
                // No selling_price key — by design
            ]],
        ]);

        $r->assertStatus(201);
        $item = $r->json('data.items.0');
        // Price must be 3500 from ProductPrice, not anything from request
        $this->assertEqualsWithDelta(3500.0, (float) $item['sellingPrice'], 0.001);
        $this->assertEqualsWithDelta(17500.0, (float) $item['subtotal'], 0.001);
        $this->assertEqualsWithDelta(17500.0, (float) $r->json('data.totalAmount'), 0.001);
    }

    public function test_frontend_cannot_override_selling_price(): void
    {
        $product  = $this->createProductWithMaster(); // 3500 sale price
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seed@test.local']);
        $this->addStock($product->id, 100, $admin->id);

        $this->actingAsApi($this->createUser('staff_penjualan'));

        // Attempt to inject a fraudulent selling_price — backend must ignore it
        $r = $this->postJson('/api/sales', [
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id'    => $product->id,
                'unit_id'       => $product->base_unit_id,
                'quantity'      => 2,
                'selling_price' => 1,  // malicious: try to sell for 1 Rupiah
            ]],
        ]);

        $r->assertStatus(201);
        $item = $r->json('data.items.0');
        // Backend ignores the injected price; uses master price 3500
        $this->assertEqualsWithDelta(3500.0, (float) $item['sellingPrice'], 0.001);
        $this->assertEqualsWithDelta(7000.0, (float) $item['subtotal'], 0.001);
    }

    public function test_sale_rejected_when_no_price_configured(): void
    {
        $product  = $this->createProductWithMaster();
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seed@test.local']);

        // Remove all sale prices for this product
        ProductPrice::where('product_id', $product->id)->where('price_type', 'sale')->delete();

        $this->actingAsApi($this->createUser('staff_penjualan'));

        $r = $this->postJson('/api/sales', [
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id' => $product->id,
                'unit_id'    => $product->base_unit_id,
                'quantity'   => 1,
            ]],
        ]);

        // InvalidArgumentException → 422 (Handler.php converts it)
        $r->assertStatus(422);
        $this->assertStringContainsString('harga jual', strtolower((string) $r->getContent()));
    }

    public function test_effective_date_resolution_latest_price_on_or_before_date(): void
    {
        $product  = $this->createProductWithMaster(); // price: 3500 effective today
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seed@test.local']);
        $this->addStock($product->id, 100, $admin->id);

        // Add an older price — should be superseded by the newer one
        ProductPrice::create([
            'product_id'     => $product->id,
            'unit_id'        => $product->base_unit_id,
            'price_type'     => 'sale',
            'amount'         => 2000,
            'effective_date' => now()->subDays(30)->toDateString(),
        ]);

        // Add a future price — should NOT be used for today's transaction
        ProductPrice::create([
            'product_id'     => $product->id,
            'unit_id'        => $product->base_unit_id,
            'price_type'     => 'sale',
            'amount'         => 9999,
            'effective_date' => now()->addDays(10)->toDateString(),
        ]);

        $this->actingAsApi($this->createUser('staff_penjualan'));
        $r = $this->postJson('/api/sales', [
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id' => $product->id,
                'unit_id'    => $product->base_unit_id,
                'quantity'   => 1,
            ]],
        ]);

        $r->assertStatus(201);
        // Must use 3500 (latest price on or before today), not 2000 (older) nor 9999 (future)
        $this->assertEqualsWithDelta(3500.0, (float) $r->json('data.items.0.sellingPrice'), 0.001);
    }

    public function test_price_snapshot_survives_master_price_change(): void
    {
        $product  = $this->createProductWithMaster(); // 3500
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seed@test.local']);
        $this->addStock($product->id, 100, $admin->id);

        $this->actingAsApi($this->createUser('staff_penjualan'));

        // Create SO at price 3500
        $soId = $this->postJson('/api/sales', [
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id' => $product->id,
                'unit_id'    => $product->base_unit_id,
                'quantity'   => 2,
            ]],
        ])->json('data.id');

        // Now change master price
        ProductPrice::where('product_id', $product->id)
            ->where('price_type', 'sale')->update(['amount' => 9999]);

        // The saved SO item must still have the original snapshot price 3500
        $item = SalesOrderItem::where('sales_order_id', $soId)->first();
        $this->assertEqualsWithDelta(3500.0, (float) $item->selling_price, 0.001);
        $this->assertEqualsWithDelta(7000.0, (float) $item->subtotal, 0.001);
    }

    // ── 2. Decimal precision (BCMath) ──────────────────────────────────────

    public function test_subtotal_uses_bcmath_not_float(): void
    {
        $product  = $this->createProductWithMaster();
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seed@test.local']);
        $this->addStock($product->id, 1000, $admin->id);

        // Set a price that exposes IEEE 754 float issues: 3 × 0.1 ≠ 0.3 in float
        ProductPrice::where('product_id', $product->id)
            ->where('price_type', 'sale')
            ->update(['amount' => '0.10']);

        $this->actingAsApi($this->createUser('staff_penjualan'));
        $r = $this->postJson('/api/sales', [
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id' => $product->id,
                'unit_id'    => $product->base_unit_id,
                'quantity'   => 3,
            ]],
        ]);

        $r->assertStatus(201);
        // BCMath: 3 × 0.10 = 0.30 exactly
        $item = $r->json('data.items.0');
        $this->assertSame('0.30', number_format((float) $item['subtotal'], 2, '.', ''));
        $this->assertSame('0.30', number_format((float) $r->json('data.totalAmount'), 2, '.', ''));
    }

    public function test_total_sums_multiple_items_precisely(): void
    {
        $product  = $this->createProductWithMaster();
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seed@test.local']);
        $this->addStock($product->id, 1000, $admin->id);

        // Add a second unit with its own price
        $dus = \App\Models\Unit::create(['name' => 'Dus', 'abbreviation' => 'dus']);
        \App\Models\ProductUnit::create([
            'product_id' => $product->id, 'unit_id' => $dus->id, 'conversion_factor' => 24,
        ]);
        ProductPrice::create([
            'product_id' => $product->id, 'unit_id' => $dus->id,
            'price_type' => 'sale', 'amount' => '84000.00',
            'effective_date' => now()->toDateString(),
        ]);

        $this->actingAsApi($this->createUser('staff_penjualan'));
        $r = $this->postJson('/api/sales', [
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'items'       => [
                // 3 pcs × 3500 = 10500.00
                ['product_id' => $product->id, 'unit_id' => $product->base_unit_id, 'quantity' => 3],
                // 2 dus × 84000 = 168000.00
                ['product_id' => $product->id, 'unit_id' => $dus->id, 'quantity' => 2],
            ],
        ]);

        $r->assertStatus(201);
        $this->assertEqualsWithDelta(10500.0,  (float) $r->json('data.items.0.subtotal'), 0.001);
        $this->assertEqualsWithDelta(168000.0, (float) $r->json('data.items.1.subtotal'), 0.001);
        $this->assertEqualsWithDelta(178500.0, (float) $r->json('data.totalAmount'), 0.001);
    }
}
