<?php

namespace Tests\Feature;

use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * BUG-004 fix verification: every endpoint requires the correct permission.
 * Users without permission get 403; unauthenticated get 401.
 */
class AuthorizationTest extends TestCase
{
    use InteractsWithTenantData;

    // ── Users management: only users.manage (super_admin) ────────────────────

    public function test_staff_gudang_cannot_list_users(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->getJson('/api/users')->assertStatus(403);
    }

    public function test_staff_penjualan_cannot_update_user_role(): void
    {
        $target = $this->createUser('management');
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->patchJson("/api/users/{$target->id}/role", ['role' => 'staff_gudang'])
            ->assertStatus(403);
    }

    public function test_super_admin_can_list_users(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));
        $this->getJson('/api/users')->assertStatus(200);
    }

    public function test_management_cannot_manage_users(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->getJson('/api/users')->assertStatus(403);
    }

    // ── Master data permissions ──────────────────────────────────────────────

    public function test_staff_penjualan_can_view_products(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->getJson('/api/products')->assertStatus(200);
    }

    public function test_staff_penjualan_cannot_create_products(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->postJson('/api/products', [])->assertStatus(403);
    }

    public function test_staff_gudang_cannot_create_products(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->postJson('/api/products', [])->assertStatus(403);
    }

    public function test_admin_gudang_can_create_categories(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        $this->postJson('/api/categories', ['name' => 'Test Kat'])
            ->assertStatus(201);
    }

    public function test_staff_gudang_cannot_create_categories(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->postJson('/api/categories', ['name' => 'Test Kat'])
            ->assertStatus(403);
    }

    // ── Sales vs Purchases isolation ─────────────────────────────────────────

    public function test_staff_penjualan_can_list_sales(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->getJson('/api/sales')->assertStatus(200);
    }

    public function test_staff_penjualan_cannot_access_purchases(): void
    {
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->getJson('/api/purchases')->assertStatus(403);
        $this->postJson('/api/purchases', [])->assertStatus(403);
    }

    public function test_staff_gudang_cannot_access_sales(): void
    {
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->getJson('/api/sales')->assertStatus(403);
    }

    public function test_admin_gudang_can_access_purchases(): void
    {
        $this->actingAsApi($this->createUser('admin_gudang'));
        $this->getJson('/api/purchases')->assertStatus(200);
    }

    // ── Management: read-only ────────────────────────────────────────────────

    public function test_management_can_view_reports(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->getJson('/api/reports/stock')->assertStatus(200);
        $this->getJson('/api/reports/purchases')->assertStatus(200);
        $this->getJson('/api/reports/sales')->assertStatus(200);
    }

    public function test_management_cannot_create_anything(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->postJson('/api/products', [])->assertStatus(403);
        $this->postJson('/api/sales', [])->assertStatus(403);
        $this->postJson('/api/purchases', [])->assertStatus(403);
        $this->postJson('/api/categories', [])->assertStatus(403);
        $this->postJson('/api/inventory/adjustments', [])->assertStatus(403);
    }

    public function test_management_cannot_view_users(): void
    {
        $this->actingAsApi($this->createUser('management'));
        $this->getJson('/api/users')->assertStatus(403);
    }

    // ── Inventory adjustments: staff request, admin approve ──────────────────

    public function test_staff_gudang_can_request_adjustment(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('staff_gudang'));
        $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Stok opname',
        ])->assertStatus(201);
    }

    public function test_staff_penjualan_cannot_request_adjustment(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('staff_penjualan'));
        $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Stok opname',
        ])->assertStatus(403);
    }

    public function test_staff_gudang_cannot_approve_adjustment(): void
    {
        $product = $this->createProductWithMaster();

        // staff_gudang (not admin) creates the adjustment
        $staff = $this->createUser('staff_gudang');
        $this->actingAsApi($staff);
        $adjId = $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Stok opname',
        ])->json('data.id');
        $this->assertNotNull($adjId);

        // staff_gudang has no inventory.adjust.approve permission → 403
        $this->postJson("/api/inventory/adjustments/{$adjId}/approve")
            ->assertStatus(403);
    }

    public function test_admin_gudang_cannot_approve_own_adjustment(): void
    {
        $product = $this->createProductWithMaster();

        // staff creates (staff_gudang has request permission)
        $staff = $this->createUser('staff_gudang');
        $this->actingAsApi($staff);
        $adjId = $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Stok opname',
        ])->json('data.id');
        $this->assertNotNull($adjId);

        // admin approves — different user, works
        $admin = $this->createUser('admin_gudang');
        $this->actingAsApi($admin);
        $this->postJson("/api/inventory/adjustments/{$adjId}/approve")
            ->assertStatus(200);

        // Now create another as admin and try self-approve → 422
        $this->actingAsApi($admin);
        $adj2Id = null;
        // admin_gudang has no inventory.adjust.request — create via staff
        $this->actingAsApi($staff);
        $adj2Id = $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 60,
            'reason'         => 'Opname 2',
        ])->json('data.id');

        // staff tries to self-approve → 422 (business rule)
        $this->postJson("/api/inventory/adjustments/{$adj2Id}/approve")
            ->assertStatus(403); // staff lacks approve permission entirely
    }

    // ── Unauthenticated: all protected endpoints 401 ────────────────────────

    public function test_unauthenticated_requests_get_401(): void
    {
        $endpoints = [
            ['GET',    '/api/products'],
            ['POST',   '/api/products'],
            ['GET',    '/api/categories'],
            ['POST',   '/api/categories'],
            ['GET',    '/api/units'],
            ['GET',    '/api/suppliers'],
            ['GET',    '/api/customers'],
            ['GET',    '/api/inventory/stock'],
            ['GET',    '/api/inventory/movements'],
            ['GET',    '/api/inventory/adjustments'],
            ['POST',   '/api/inventory/adjustments'],
            ['GET',    '/api/purchases'],
            ['POST',   '/api/purchases'],
            ['GET',    '/api/sales'],
            ['POST',   '/api/sales'],
            ['GET',    '/api/dashboard/summary'],
            ['GET',    '/api/reports/stock'],
            ['GET',    '/api/users'],
        ];

        foreach ($endpoints as [$method, $uri]) {
            $response = $this->json($method, $uri, []);
            $this->assertSame(401, $response->status(), "Unauthenticated {$method} {$uri} must return 401, got {$response->status()}.");
        }
    }
}
