<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Supplier;
use App\Models\Unit;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Master data CRUD + SQLite-compatible search verification (BUG-001).
 */
class MasterDataCrudTest extends TestCase
{
    use InteractsWithTenantData;

    // ── Categories ────────────────────────────────────────────────────────────

    public function test_category_crud_and_search(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));

        // Create
        $r = $this->postJson('/api/categories', ['name' => 'Minuman', 'description' => 'Air mineral']);
        $r->assertStatus(201);
        $catId = $r->json('data.id');

        // Search — exact (case-insensitive via LOWER)
        $r = $this->getJson('/api/categories?search=minuman');
        $r->assertStatus(200);
        $this->assertSame($catId, $r->json('items.0.id'));

        // Search — partial
        $r = $this->getJson('/api/categories?search=minu');
        $this->assertNotEmpty($r->json('items'));

        // Search — case-mixed
        $r = $this->getJson('/api/categories?search=MiNuMaN');
        $this->assertNotEmpty($r->json('items'));

        // Search — empty result
        $r = $this->getJson('/api/categories?search=zzznotfound');
        $this->assertSame(0, count($r->json('items')));

        // Search — empty input returns all
        $r = $this->getJson('/api/categories');
        $this->assertGreaterThanOrEqual(1, count($r->json('items')));

        // Search — special characters do not throw SQL error
        $r = $this->getJson('/api/categories?search=' . rawurlencode("50%' --"));
        $r->assertStatus(200);

        // Update
        $r = $this->putJson("/api/categories/{$catId}", ['name' => 'Minuman & Sirup', 'description' => 'Updated']);
        $r->assertStatus(200)->assertJsonPath('data.name', 'Minuman & Sirup');

        // Duplicate name rejected
        $this->postJson('/api/categories', ['name' => 'Minuman & Sirup'])
            ->assertStatus(422)->assertJsonValidationErrors(['name']);
    }

    // ── Units ─────────────────────────────────────────────────────────────────

    public function test_unit_crud_and_search(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));

        $r = $this->postJson('/api/units', ['name' => 'Pieces', 'abbreviation' => 'pcs']);
        $r->assertStatus(201);

        $r = $this->postJson('/api/units', ['name' => 'Dus', 'abbreviation' => 'dus']);
        $r->assertStatus(201);

        // Search by abbreviation, case-insensitive
        $r = $this->getJson('/api/units?search=PCS');
        $r->assertStatus(200);
        $this->assertSame('pcs', $r->json('data.0.abbreviation'));

        // Duplicate abbreviation rejected
        $this->postJson('/api/units', ['name' => 'Pieces 2', 'abbreviation' => 'pcs'])
            ->assertStatus(422);

        // Special chars in search
        $r = $this->getJson('/api/units?search=' . rawurlencode("p_c's"));
        $r->assertStatus(200);
    }

    // ── Suppliers ─────────────────────────────────────────────────────────────

    public function test_supplier_crud_and_search(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));

        $r = $this->postJson('/api/suppliers', [
            'name' => 'PT Sumber Rejeki', 'contact_person' => 'Andi Wijaya',
            'phone' => '021-555-0101', 'address' => 'Jakarta', 'status' => 'active',
        ]);
        $r->assertStatus(201);
        $id = $r->json('data.id');

        $this->postJson('/api/suppliers', [
            'name' => 'CV Mitra Persada', 'contact_person' => 'Bunga',
            'phone' => '021-555-0102', 'address' => 'Bekasi', 'status' => 'active',
        ])->assertStatus(201);

        // Search by name
        $r = $this->getJson('/api/suppliers?search=sumber');
        $this->assertSame($id, $r->json('items.0.id'));

        // Search by contact person
        $r = $this->getJson('/api/suppliers?search=andi');
        $this->assertNotEmpty($r->json('items'));

        // Search by phone
        $r = $this->getJson('/api/suppliers?search=0102');
        $this->assertNotEmpty($r->json('items'));

        // Update
        $r = $this->putJson("/api/suppliers/{$id}", [
            'name' => 'PT Sumber Rejeki Updated', 'contact_person' => 'Andi',
            'phone' => '021-555-0101', 'address' => 'Jakarta', 'status' => 'active',
        ]);
        $r->assertStatus(200)->assertJsonPath('data.name', 'PT Sumber Rejeki Updated');

        // Invalid status rejected
        $this->postJson('/api/suppliers', ['name' => 'X', 'status' => 'bogus'])
            ->assertStatus(422);
    }

    // ── Customers ─────────────────────────────────────────────────────────────

    public function test_customer_crud_and_search(): void
    {
        // super_admin has all permissions including customers.manage
        $this->actingAsApi($this->createUser('super_admin'));

        $r = $this->postJson('/api/customers', [
            'name' => 'Toko Makmur Jaya', 'phone' => '021-555-0201',
            'address' => 'Depok', 'status' => 'active',
        ]);
        $r->assertStatus(201);
        $id = $r->json('data.id');

        // Search
        $r = $this->getJson('/api/customers?search=MAKMUR');
        $this->assertSame($id, $r->json('items.0.id'));

        // Search by phone
        $r = $this->getJson('/api/customers?search=0201');
        $this->assertNotEmpty($r->json('items'));

        // Update
        $r = $this->putJson("/api/customers/{$id}", [
            'name' => 'Toko Makmur Jaya II', 'phone' => '021-555-0201',
            'address' => 'Depok', 'status' => 'active',
        ]);
        $r->assertStatus(200)->assertJsonPath('data.name', 'Toko Makmur Jaya II');

        // Missing name rejected
        $this->postJson('/api/customers', ['status' => 'active'])
            ->assertStatus(422)->assertJsonValidationErrors(['name']);
    }

    // ── Product search (name + SKU) ──────────────────────────────────────────

    public function test_product_search_by_name_and_sku(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin_gudang'));

        // Search by name (case-insensitive)
        $r = $this->getJson('/api/products?search=air mineral');
        $this->assertSame($product->id, $r->json('items.0.id'));

        // Search by SKU
        $r = $this->getJson('/api/products?search=sku-test');
        $this->assertSame($product->id, $r->json('items.0.id'));

        // Search with special chars — no SQL error
        $r = $this->getJson('/api/products?search=' . rawurlencode("air%'_"));
        $r->assertStatus(200);

        // Search empty result
        $r = $this->getJson('/api/products?search=zzz');
        $this->assertSame(0, count($r->json('items')));
    }

    public function test_product_status_toggle(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin_gudang'));

        $this->patchJson("/api/products/{$product->id}/status", ['status' => 'inactive'])
            ->assertStatus(200)->assertJsonPath('data.status', 'inactive');

        $this->patchJson("/api/products/{$product->id}/status", ['status' => 'active'])
            ->assertStatus(200)->assertJsonPath('data.status', 'active');

        $this->patchJson("/api/products/{$product->id}/status", ['status' => 'bogus'])
            ->assertStatus(422);
    }

    public function test_product_requires_base_unit_conversion_factor_one(): void
    {
        $this->createProductWithMaster(); // seeds category + unit
        $this->actingAsApi($this->createUser('admin_gudang'));

        $categoryId = \App\Models\Category::first()->id;
        $unitId     = \App\Models\Unit::first()->id;

        // Base unit conversion factor must be 1 — service throws, handler converts to 500
        $r = $this->postJson('/api/products', [
            'sku' => 'SKU-BAD-001', 'name' => 'Bad Product',
            'category_id' => $categoryId, 'base_unit_id' => $unitId,
            'minimum_stock' => 0, 'status' => 'active',
            'units' => [['unit_id' => $unitId, 'conversion_factor' => 2]], // wrong
            'prices' => [],
        ]);
        $r->assertStatus(422);
        $this->assertNotNull($r->exception);
        $this->assertStringContainsString('faktor konversi', strtolower((string) $r->exception->getMessage()));
    }
}
