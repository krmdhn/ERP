<?php

namespace Tests\Feature;

use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Every endpoint requires the correct permission.
 * Users without permission get 403; unauthenticated get 401.
 *
 * Role model (simplified):
 *   super_admin — all permissions (only one exists)
 *   admin       — read + sales/customers + dashboard/reports
 */
class AuthorizationTest extends TestCase
{
    use InteractsWithTenantData;

    // ── Users management: only users.manage (super_admin) ────────────────────

    public function test_admin_cannot_list_users(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/users')->assertStatus(403);
    }

    public function test_super_admin_can_list_users(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));
        $this->getJson('/api/users')->assertStatus(200);
    }

    // ── Master data permissions ───────────────────────────────────────────────

    public function test_admin_can_view_products(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/products')->assertStatus(200);
    }

    public function test_admin_cannot_create_products(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->postJson('/api/products', [])->assertStatus(403);
    }

    public function test_super_admin_can_create_categories(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));
        $this->postJson('/api/categories', ['name' => 'Test Kat'])
            ->assertStatus(201);
    }

    public function test_admin_cannot_create_categories(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->postJson('/api/categories', ['name' => 'Test Kat'])
            ->assertStatus(403);
    }

    // ── Sales (admin has sales.*) ─────────────────────────────────────────────

    public function test_admin_can_list_sales(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/sales')->assertStatus(200);
    }

    public function test_admin_cannot_access_purchases(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        // purchases route removed — returns 404
        $this->getJson('/api/purchases')->assertStatus(404);
        $this->postJson('/api/purchases', [])->assertStatus(404);
    }

    public function test_super_admin_can_access_purchases(): void
    {
        // purchases route removed — always 404 regardless of permissions
        $this->actingAsApi($this->createUser('super_admin'));
        $this->getJson('/api/purchases')->assertStatus(404);
    }

    // ── Reports (admin has reports.view) ─────────────────────────────────────

    public function test_admin_can_view_reports(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/reports/stock')->assertStatus(200);
        // purchases report removed — endpoint must 404
        $this->getJson('/api/reports/purchases')->assertStatus(404);
        $this->getJson('/api/reports/sales')->assertStatus(200);
    }

    public function test_admin_cannot_create_products_categories_purchases(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->postJson('/api/products', [])->assertStatus(403);
        // /api/purchases removed
        $this->postJson('/api/categories', [])->assertStatus(403);
    }

    public function test_admin_cannot_view_users(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->getJson('/api/users')->assertStatus(403);
    }

    // ── Inventory adjustments: super_admin can request + approve ─────────────

    public function test_super_admin_can_request_adjustment(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('super_admin'));
        $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Stok opname',
        ])->assertStatus(201);
    }

    public function test_admin_cannot_request_adjustment(): void
    {
        $product = $this->createProductWithMaster();
        $this->actingAsApi($this->createUser('admin'));
        $this->postJson('/api/inventory/adjustments', [
            'product_id'     => $product->id,
            'physical_count' => 50,
            'reason'         => 'Stok opname',
        ])->assertStatus(403);
    }

    public function test_admin_cannot_approve_adjustment(): void
    {
        // approval endpoint removed — adjustments apply directly; must 404
        $this->actingAsApi($this->createUser('admin', ['email' => 'admin2@test.local']));
        $this->postJson('/api/inventory/adjustments/1/approve')->assertStatus(404);

        // adjust.approve also guards stock-in — admin gets 403 there
        $this->postJson('/api/inventory/stock-in', [])->assertStatus(403);
    }

    // ── Unauthenticated: all protected endpoints 401 ─────────────────────────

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
            ['GET',    '/api/sales'],
            ['POST',   '/api/sales'],
            ['GET',    '/api/dashboard/summary'],
            ['GET',    '/api/reports/stock'],
            ['GET',    '/api/users'],
        ];

        foreach ($endpoints as [$method, $uri]) {
            $response = $this->json($method, $uri, []);
            $this->assertSame(
                401,
                $response->status(),
                "Unauthenticated {$method} {$uri} must return 401, got {$response->status()}.",
            );
        }
    }
}
