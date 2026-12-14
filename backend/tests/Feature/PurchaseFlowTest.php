<?php

namespace Tests\Feature;

use App\Models\PurchaseOrder;
use App\Models\StockBalance;
use App\Models\StockMovement;
use App\Models\Unit;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Purchase flow: draft, post, receive (stock increase), cancel,
 * document number uniqueness (BUG-002/016).
 */
class PurchaseFlowTest extends TestCase
{
    use InteractsWithTenantData;

    /**
     * Build payload against a freshly seeded product+supplier.
     * Returns [payload, productId].
     */
    private function purchasePayload(array $itemOverrides = []): array
    {
        $product  = $this->createProductWithMaster();
        $supplier = $this->createSupplier();
        $item = array_merge([
            'product_id'     => $product->id,
            'unit_id'        => $product->base_unit_id,
            'quantity'       => 10,
            'purchase_price' => 2000,
        ], $itemOverrides);

        return [[
            'supplier_id' => $supplier->id,
            'date'        => now()->toDateString(),
            'notes'       => 'Test PO',
            'post'        => false,
            'items'       => [$item],
        ], $product->id];
    }

    public function test_purchase_draft_creation(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        [$payload, $productId] = $this->purchasePayload();

        $r = $this->postJson('/api/purchases', $payload);
        $r->assertStatus(201)
            ->assertJsonPath('data.status', 'DRAFT');
        $this->assertEqualsWithDelta(20000.0, (float) $r->json('data.totalAmount'), 0.001);

        // Draft must not touch stock
        $this->assertSame(0.0, (float) (StockBalance::where('product_id', $productId)->value('quantity_base') ?? 0));
        $this->assertSame(0, StockMovement::count());
    }

    public function test_purchase_post_then_receive_increases_stock(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        [$payload, $productId] = $this->purchasePayload();

        $poId = $this->postJson('/api/purchases', $payload)->json('data.id');

        $r = $this->postJson("/api/purchases/{$poId}/post");
        $r->assertStatus(200)->assertJsonPath('data.status', 'WAITING_RECEIPT');

        $this->assertSame(0.0, (float) (StockBalance::where('product_id', $productId)->value('quantity_base') ?? 0));

        $r = $this->postJson("/api/purchases/{$poId}/receive");
        $r->assertStatus(200)->assertJsonPath('data.status', 'COMPLETED');

        $this->assertSame(10.0, (float) StockBalance::where('product_id', $productId)->value('quantity_base'));
        $this->assertSame(1, StockMovement::where('movement_type', 'IN')->count());
    }

    public function test_purchase_cannot_receive_twice(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        [$payload, $productId] = $this->purchasePayload();

        $poId = $this->postJson('/api/purchases', $payload)->json('data.id');
        $this->postJson("/api/purchases/{$poId}/post");
        $this->postJson("/api/purchases/{$poId}/receive")->assertStatus(200);

        // Second receive rejected (422 from RuntimeException handler)
        $r = $this->postJson("/api/purchases/{$poId}/receive");
        $r->assertStatus(422);
        // Stock not doubled
        $this->assertSame(10.0, (float) StockBalance::where('product_id', $productId)->value('quantity_base'));
    }

    public function test_purchase_cancel_draft(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        [$payload] = $this->purchasePayload();

        $poId = $this->postJson('/api/purchases', $payload)->json('data.id');
        $r = $this->postJson("/api/purchases/{$poId}/cancel");
        $r->assertStatus(200)->assertJsonPath('data.status', 'CANCELLED');
    }

    public function test_purchase_cancel_completed_rejected(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        [$payload] = $this->purchasePayload();

        $poId = $this->postJson('/api/purchases', $payload)->json('data.id');
        $this->postJson("/api/purchases/{$poId}/post");
        $this->postJson("/api/purchases/{$poId}/receive");

        $r = $this->postJson("/api/purchases/{$poId}/cancel");
        $r->assertStatus(422);
    }

    public function test_sequential_purchase_numbers(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        $year = now()->year;

        [$payload1] = $this->purchasePayload();
        $a = $this->postJson('/api/purchases', $payload1)->json('data.purchaseNumber');

        [$payload2] = $this->purchasePayload();
        $b = $this->postJson('/api/purchases', $payload2)->json('data.purchaseNumber');

        $this->assertSame("PO-{$year}-0001", $a);
        $this->assertSame("PO-{$year}-0002", $b);
    }

    public function test_purchase_number_uniqueness_enforced_by_db(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        [$payload] = $this->purchasePayload();
        $this->postJson('/api/purchases', $payload)->assertStatus(201);
        $po = PurchaseOrder::first();
        $this->assertNotNull($po);

        $this->expectException(\Illuminate\Database\UniqueConstraintViolationException::class);
        PurchaseOrder::create([
            'purchase_number' => $po->purchase_number,
            'supplier_id'     => $po->supplier_id,
            'date'            => $po->date,
            'status'          => 'DRAFT',
            'total_amount'    => 0,
            'created_by'      => $po->created_by,
        ]);
    }

    public function test_duplicate_purchase_submission_creates_two_orders(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        [$payload] = $this->purchasePayload();

        $r1 = $this->postJson('/api/purchases', $payload);
        $r2 = $this->postJson('/api/purchases', $payload);

        $r1->assertStatus(201);
        $r2->assertStatus(201);
        $this->assertNotSame($r1->json('data.purchaseNumber'), $r2->json('data.purchaseNumber'));
        $this->assertSame(2, PurchaseOrder::count());
    }

    public function test_purchase_rollback_on_invalid_product_unit(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        $product  = $this->createProductWithMaster();
        $supplier = $this->createSupplier();
        // Orphan unit not linked to this product (firstOrFail in service throws → rollback)
        $orphan = Unit::create(['name' => 'Lusin', 'abbreviation' => 'lusin']);

        $r = $this->postJson('/api/purchases', [
            'supplier_id' => $supplier->id,
            'date'        => now()->toDateString(),
            'items'       => [[
                'product_id'     => $product->id,
                'unit_id'        => $orphan->id,
                'quantity'       => 1,
                'purchase_price' => 100,
            ]],
        ]);
        // firstOrFail → ModelNotFoundException → 404, transaction rolled back
        $r->assertStatus(404);
        $this->assertSame(0, PurchaseOrder::count(), 'PO creation must roll back completely.');
    }

    public function test_purchase_validates_required_fields(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        $this->postJson('/api/purchases', [])->assertStatus(422)
            ->assertJsonValidationErrors(['supplier_id', 'date', 'items']);
    }
}
