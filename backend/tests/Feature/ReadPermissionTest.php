<?php

namespace Tests\Feature;

use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Task §4: Separated read vs manage permissions for categories and units.
 * Verifies that roles needing read access for transaction forms can read
 * without being able to write master data.
 */
class ReadPermissionTest extends TestCase
{
    use InteractsWithTenantData;

    // ── Categories ──────────────────────────────────────────────────────────

    public function test_staff_gudang_can_read_categories(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->getJson('/api/categories')->assertStatus(200);
    }

    public function test_staff_penjualan_can_read_categories(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->getJson('/api/categories')->assertStatus(200);
    }

    public function test_management_can_read_categories(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->getJson('/api/categories')->assertStatus(200);
    }

    public function test_staff_gudang_cannot_create_categories(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->postJson('/api/categories', ['name' => 'Test'])->assertStatus(403);
    }

    public function test_staff_penjualan_cannot_create_categories(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->postJson('/api/categories', ['name' => 'Test'])->assertStatus(403);
    }

    public function test_management_cannot_create_categories(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->postJson('/api/categories', ['name' => 'Test'])->assertStatus(403);
    }

    public function test_admin_gudang_can_create_categories(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        $this->postJson('/api/categories', ['name' => 'Kategori Baru'])->assertStatus(201);
    }

    // ── Units ───────────────────────────────────────────────────────────────

    public function test_staff_gudang_can_read_units(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->getJson('/api/units')->assertStatus(200);
    }

    public function test_staff_penjualan_can_read_units(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->getJson('/api/units')->assertStatus(200);
    }

    public function test_management_can_read_units(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->getJson('/api/units')->assertStatus(200);
    }

    public function test_staff_gudang_cannot_create_units(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->postJson('/api/units', ['name' => 'Karton', 'abbreviation' => 'krt'])->assertStatus(403);
    }

    public function test_staff_penjualan_cannot_create_units(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->postJson('/api/units', ['name' => 'Karton', 'abbreviation' => 'krt'])->assertStatus(403);
    }

    public function test_management_cannot_create_units(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->postJson('/api/units', ['name' => 'Karton', 'abbreviation' => 'krt'])->assertStatus(403);
    }

    public function test_admin_gudang_can_create_units(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        $this->postJson('/api/units', ['name' => 'Karton', 'abbreviation' => 'krt'])->assertStatus(201);
    }

    // ── Old AuthorizationTest coverage still holds for categories.manage ───

    public function test_unauthenticated_cannot_read_categories(): void
    {
        $this->getJson('/api/categories')->assertStatus(401);
    }

    public function test_unauthenticated_cannot_read_units(): void
    {
        $this->getJson('/api/units')->assertStatus(401);
    }
}
