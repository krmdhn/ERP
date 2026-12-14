<?php

namespace Tests\Concerns;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\ProductUnit;
use App\Models\Supplier;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

/**
 * Shared fixtures: runs migrations via RefreshDatabase, seeds roles/permissions,
 * and provides helpers to create users of each role plus a master-data set
 * (category, unit, product with conversion + sale price).
 */
trait InteractsWithTenantData
{
    use RefreshDatabase;

    protected function seedRolesAndPermissions(): void
    {
        $this->artisan('db:seed', ['--class' => 'RolesAndPermissionsSeeder']);
    }

    protected function createUser(string $role, array $overrides = []): User
    {
        $this->seedRolesAndPermissionsOnce();
        $user = User::create(array_merge([
            'name'     => ucfirst(str_replace('_', ' ', $role)) . ' User',
            'email'    => $role . '@test.local',
            'password' => Hash::make('Password@123'),
            'status'   => 'active',
        ], $overrides));
        $user->assignRole($role);
        return $user;
    }

    protected bool $rolesSeeded = false;

    protected function seedRolesAndPermissionsOnce(): void
    {
        if (!$this->rolesSeeded) {
            $this->artisan('db:seed', ['--class' => 'RolesAndPermissionsSeeder']);
            $this->rolesSeeded = true;
        }
    }

    /**
     * Create a master-data set: category, base unit (pcs), product with
     * base-unit conversion + sale price. Idempotent for category/unit names.
     */
    protected function createProductWithMaster(array $productOverrides = []): Product
    {
        $this->seedRolesAndPermissionsOnce();
        $category = Category::firstOrCreate(['name' => 'Minuman'], ['description' => 'Air mineral']);
        $unit     = Unit::firstOrCreate(['abbreviation' => 'pcs'], ['name' => 'Pieces']);
        $sku      = $productOverrides['sku'] ?? ('SKU-TEST-' . str_pad((string) (Product::count() + 1), 3, '0', STR_PAD_LEFT));
        $product  = Product::create(array_merge([
            'sku'           => $sku,
            'name'          => 'Air Mineral 600 ml',
            'category_id'   => $category->id,
            'base_unit_id'  => $unit->id,
            'minimum_stock' => 10,
            'status'        => 'active',
        ], $productOverrides));
        ProductUnit::firstOrCreate([
            'product_id' => $product->id,
            'unit_id'    => $unit->id,
        ], ['conversion_factor' => 1]);
        ProductPrice::create([
            'product_id' => $product->id,
            'unit_id'    => $unit->id,
            'price_type' => 'sale',
            'amount'     => 3500,
            'effective_date' => now()->toDateString(),
        ]);
        return $product->fresh();
    }

    protected function createSupplier(): Supplier
    {
        return Supplier::create([
            'name' => 'PT Sumber Test',
            'status' => 'active',
        ]);
    }

    protected function createCustomer(): Customer
    {
        return Customer::create([
            'name' => 'Toko Test Jaya',
            'status' => 'active',
        ]);
    }

    /**
     * Login as the given user via Sanctum token (simpler than SPA cookies in tests).
     */
    protected function actingAsApi(User $user): static
    {
        $this->actingAs($user, 'sanctum');
        return $this;
    }
}
