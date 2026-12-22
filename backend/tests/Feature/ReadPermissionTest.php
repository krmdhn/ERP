<?php

namespace Tests\Feature;

use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Separated read vs manage permissions for categories and units.
 * admin has *.view but not *.manage; super_admin has both.
 */
class ReadPermissionTest extends TestCase
{
    use InteractsWithTenantData;

    // ── Categories ──────────────────────────────────────────────────────────

    public function test_admin_can_read_categories(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/categories')->assertStatus(200);
    }

    public function test_super_admin_can_read_categories(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));
        $this->getJson('/api/categories')->assertStatus(200);
    }

    public function test_admin_cannot_create_categories(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->postJson('/api/categories', ['name' => 'Test'])->assertStatus(403);
    }

    public function test_super_admin_can_create_categories(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));
        $this->postJson('/api/categories', ['name' => 'Kategori Baru'])->assertStatus(201);
    }

    // ── Units ───────────────────────────────────────────────────────────────

    public function test_admin_can_read_units(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/units')->assertStatus(200);
    }

    public function test_super_admin_can_read_units(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));
        $this->getJson('/api/units')->assertStatus(200);
    }

    public function test_admin_cannot_create_units(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->postJson('/api/units', ['name' => 'Karton', 'abbreviation' => 'krt'])->assertStatus(403);
    }

    public function test_super_admin_can_create_units(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));
        $this->postJson('/api/units', ['name' => 'Karton', 'abbreviation' => 'krt'])->assertStatus(201);
    }

    // ── Unauthenticated ──────────────────────────────────────────────────────

    public function test_unauthenticated_cannot_read_categories(): void
    {
        $this->getJson('/api/categories')->assertStatus(401);
    }

    public function test_unauthenticated_cannot_read_units(): void
    {
        $this->getJson('/api/units')->assertStatus(401);
    }
}
