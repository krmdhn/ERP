<?php

namespace Tests\Feature;

use App\Models\StockBalance;
use App\Models\StockMovement;
use App\Models\Unit;
use App\Services\InventoryService;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Inventory: stock balance, movements, adjustment + stock-in workflows.
 *
 * Adjustment model changed: super_admin creates and immediately applies
 * in one request (no separate approve/reject step).
 * Permission: inventory.adjust.approve
 */
class InventoryAdjustmentTest extends TestCase
{
    use InteractsWithTenantData;

    public function test_stock_list_shows_available_and_low_flag(): void
    {
        $product = $this->createProductWithMaster(['minimum_stock' => 100]);
        $seeder  = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 50.0, 'PO-SEED-0001', 'purchase', 50.0, $product->base_unit_id, 1, $seeder->id,
        );

        $this->actingAsApi($this->createUser('super_admin', ['email' => 'admin1@test.local']));
        $r = $this->getJson('/api/inventory/stock');
        $r->assertStatus(200);

        $row = collect($r->json('items'))->first(fn ($i) => $i['productId'] === $product->id);
        $this->assertNotNull($row);
        $this->assertEqualsWithDelta(50.0, (float) $row['availableStock'], 0.001);
        $this->assertSame('low', $row['status'], '50 < minimum 100 must be flagged low.');
    }

    public function test_movements_list_records_in_out(): void
    {
        $product = $this->createProductWithMaster();
        $seeder  = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        $inv     = app(InventoryService::class);
        $inv->increaseStock($product->id, 20.0, 'PO-1', 'purchase', 20.0, $product->base_unit_id, 1, $seeder->id);
        $inv->decreaseStock($product->id, 5.0, 'SO-1', 'sales', 5.0, $product->base_unit_id, 1, $seeder->id);

        $this->actingAsApi($this->createUser('super_admin', ['email' => 'admin1@test.local']));
        $r = $this->getJson('/api/inventory/movements');
        $r->assertStatus(200);
        $this->assertSame(2, count($r->json('items')));

        $r = $this->getJson('/api/inventory/movements?movement_type=IN');
        $this->assertSame(1, count($r->json('items')));

        $r = $this->getJson('/api/inventory/movements?reference=so');
        $this->assertSame(1, count($r->json('items')));
        $this->assertSame('OUT', $r->json('items.0.movementType'));
    }

    public function test_adjustment_creates_and_immediately_applies(): void
    {
        $product = $this->createProductWithMaster();
        $seeder  = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 80.0, 'PO-SEED-0001', 'purchase', 80.0, $product->base_unit_id, 1, $seeder->id,
        );

        $operator = $this->createUser('super_admin', ['email' => 'operator@test.local']);
        $this->actingAsApi($operator);

        $r = $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 75,
            'reason'         => 'Stok opname bulanan',
        ]);
        $r->assertStatus(201)
            ->assertJsonPath('data.status', 'approved');

        $this->assertEqualsWithDelta(-5.0, (float) $r->json('data.difference'), 0.001);

        // Stock must have changed immediately
        $this->assertSame(75.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));
        $this->assertSame(1, StockMovement::where('movement_type', 'ADJUSTMENT')->count());
    }

    public function test_adjustment_zero_difference_accepted(): void
    {
        $product = $this->createProductWithMaster();
        $seeder  = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 50.0, 'PO-SEED-0001', 'purchase', 50.0, $product->base_unit_id, 1, $seeder->id,
        );

        $this->actingAsApi($seeder);
        $r = $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Konfirmasi stok benar',
        ]);
        $r->assertStatus(201);
        $this->assertEqualsWithDelta(0.0, (float) $r->json('data.difference'), 0.001);
    }

    public function test_admin_cannot_post_adjustment(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin', ['email' => 'admin1@test.local']));
        $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Stok opname',
        ])->assertStatus(403);
    }

    public function test_negative_stock_prevented(): void
    {
        $product = $this->createProductWithMaster();
        $seeder  = $this->createUser('super_admin', ['email' => 'seeder@test.local']);

        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('tidak mencukupi');

        app(InventoryService::class)->decreaseStock(
            $product->id, 1.0, 'SO-NEG-1', 'sales', 1.0, $product->base_unit_id, 1, $seeder->id,
        );
    }

    public function test_unit_conversion_multiplies_to_base(): void
    {
        $product = $this->createProductWithMaster();
        $dus = Unit::create(['name' => 'Dus', 'abbreviation' => 'dus']);
        \App\Models\ProductUnit::create([
            'product_id'        => $product->id,
            'unit_id'           => $dus->id,
            'conversion_factor' => 12,
        ]);
        $seeder = $this->createUser('super_admin', ['email' => 'seeder@test.local']);

        app(InventoryService::class)->increaseStock(
            $product->id, 24.0, 'PO-CONV-1', 'purchase', 2.0, $dus->id, 12, $seeder->id,
        );

        $this->assertSame(24.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));
        $this->assertSame(24.0, (float) StockMovement::first()->quantity_base);
        $this->assertSame(2.0,  (float) StockMovement::first()->quantity);
    }

    // ── Stock-In endpoint ────────────────────────────────────────────────────

    public function test_stock_in_increases_stock_and_returns_reference(): void
    {
        $this->seedRolesAndPermissionsOnce();
        // Ensure pcs unit exists
        $pcsUnit = \App\Models\Unit::firstOrCreate(['abbreviation' => 'pcs'], ['name' => 'Pieces']);
        $product = $this->createProductWithMaster();

        // Ensure pcs product_unit exists
        \App\Models\ProductUnit::firstOrCreate(
            ['product_id' => $product->id, 'unit_id' => $pcsUnit->id],
            ['conversion_factor' => 1],
        );

        $admin = $this->createUser('super_admin', ['email' => 'actor@test.local']);
        $this->actingAsApi($admin);

        $r = $this->postJson('/api/inventory/stock-in', [
            'product_id' => $product->id,
            'unit_id'    => $pcsUnit->id,
            'quantity'   => 50,
            'cost_price' => 3000,  // wajib sejak avg_cost feature
            'notes'      => 'Test masuk',
            'price_pcs'  => 5000,
        ]);

        $r->assertStatus(201);
        $this->assertStringStartsWith('BM-', $r->json('referenceNumber'));
        $balance = StockBalance::where('product_id', $product->id)->first();
        $this->assertSame(50.0, (float) $balance->quantity_base);
        $this->assertEqualsWithDelta(3000.0, (float) $balance->avg_cost, 0.01);

        // Price should be upserted
        $price = \App\Models\ProductPrice::where('product_id', $product->id)
            ->where('unit_id', $pcsUnit->id)->where('price_type', 'sale')->first();
        $this->assertNotNull($price);
        $this->assertEqualsWithDelta(5000.0, (float) $price->amount, 0.01);
    }

    public function test_admin_cannot_post_stock_in(): void
    {
        $pcsUnit = \App\Models\Unit::firstOrCreate(['abbreviation' => 'pcs'], ['name' => 'Pieces']);
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin', ['email' => 'admin1@test.local']));

        $this->postJson('/api/inventory/stock-in', [
            'product_id' => $product->id,
            'unit_id'    => $pcsUnit->id,
            'quantity'   => 10,
        ])->assertStatus(403);
    }
}
