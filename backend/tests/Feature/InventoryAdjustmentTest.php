<?php

namespace Tests\Feature;

use App\Models\StockBalance;
use App\Models\StockMovement;
use App\Models\Unit;
use App\Services\InventoryService;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Inventory: stock balance, movements, adjustment workflow (request → approve/reject),
 * minimum stock, negative stock prevention, unit conversion.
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

        $this->actingAsApi($this->createUser('admin_gudang'));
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

        $this->actingAsApi($this->createUser('admin_gudang'));
        $r = $this->getJson('/api/inventory/movements');
        $r->assertStatus(200);
        $this->assertSame(2, count($r->json('items')));

        $r = $this->getJson('/api/inventory/movements?movement_type=IN');
        $this->assertSame(1, count($r->json('items')));

        $r = $this->getJson('/api/inventory/movements?reference=so');
        $this->assertSame(1, count($r->json('items')));
        $this->assertSame('OUT', $r->json('items.0.movementType'));
    }

    public function test_adjustment_full_workflow(): void
    {
        $product = $this->createProductWithMaster();
        $seeder  = $this->createUser('super_admin', ['email' => 'seeder@test.local']);
        app(InventoryService::class)->increaseStock(
            $product->id, 80.0, 'PO-SEED-0001', 'purchase', 80.0, $product->base_unit_id, 1, $seeder->id,
        );

        $staff = $this->createUser('staff_gudang');
        $admin = $this->createUser('admin_gudang');

        // 1. Staff requests adjustment (physical 75, system 80 → diff -5)
        $this->actingAsApi($staff);
        $r = $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 75,
            'reason'         => 'Stok opname bulanan',
        ]);
        $r->assertStatus(201)->assertJsonPath('data.status', 'pending');
        $adjId = $r->json('data.id');
        $this->assertNotNull($adjId);
        $this->assertEqualsWithDelta(-5.0, (float) $r->json('data.difference'), 0.001);

        $this->assertSame(80.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));

        // 2. Admin approves — stock 75, ADJUSTMENT movement recorded
        $this->actingAsApi($admin);
        $r = $this->postJson("/api/inventory/adjustments/{$adjId}/approve");
        $r->assertStatus(200)->assertJsonPath('data.status', 'approved');

        $this->assertSame(75.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));
        $this->assertSame(1, StockMovement::where('movement_type', 'ADJUSTMENT')->count());

        // 3. Processed adjustment cannot be re-processed
        $r = $this->postJson("/api/inventory/adjustments/{$adjId}/approve");
        $r->assertStatus(422);
    }

    public function test_adjustment_reject_workflow(): void
    {
        $product = $this->createProductWithMaster();
        $staff = $this->createUser('staff_gudang');
        $admin = $this->createUser('admin_gudang');

        $this->actingAsApi($staff);
        $adjId = $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 10,
            'reason'         => 'Rusak',
        ])->json('data.id');
        $this->assertNotNull($adjId);

        $this->actingAsApi($admin);
        $r = $this->postJson("/api/inventory/adjustments/{$adjId}/reject");
        $r->assertStatus(200)->assertJsonPath('data.status', 'rejected');

        $this->assertSame(0.0, (float) (StockBalance::where('product_id', $product->id)->value('quantity_base') ?? 0));
    }

    public function test_negative_stock_prevented(): void
    {
        $product = $this->createProductWithMaster();
        $seeder = $this->createUser('super_admin', ['email' => 'seeder@test.local']);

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
            'product_id' => $product->id,
            'unit_id'    => $dus->id,
            'conversion_factor' => 12,
        ]);
        $seeder = $this->createUser('super_admin', ['email' => 'seeder@test.local']);

        // IN 2 dus = 24 base units
        app(InventoryService::class)->increaseStock(
            $product->id, 24.0, 'PO-CONV-1', 'purchase', 2.0, $dus->id, 12, $seeder->id,
        );

        $this->assertSame(24.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));
        $this->assertSame(24.0, (float) StockMovement::first()->quantity_base);
        $this->assertSame(2.0, (float) StockMovement::first()->quantity);
    }
}
