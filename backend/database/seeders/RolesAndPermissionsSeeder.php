<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            'dashboard.view',
            'users.manage',
            'roles.manage',
            'products.manage',
            'products.view',
            // Split read vs manage for categories and units (task §4):
            // All roles that handle transactions need read access to pick
            // categories/units without getting write access to master data.
            'categories.view',
            'categories.manage',
            'units.view',
            'units.manage',
            'suppliers.manage',
            'suppliers.view',
            'customers.manage',
            'customers.view',
            'inventory.view',
            'inventory.adjust.request',
            'inventory.adjust.approve',
            'purchases.manage',
            'purchases.view',
            'sales.manage',
            'sales.view',
            'sales.invoice',
            'reports.view',
            'integrations.manage',
        ];

        foreach ($permissions as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
        }

        $roles = [
            'super_admin' => $permissions,

            'admin_gudang' => [
                'dashboard.view',
                'products.manage', 'products.view',
                'categories.view', 'categories.manage',
                'units.view',      'units.manage',
                'suppliers.manage', 'suppliers.view',
                'customers.view',
                'inventory.view', 'inventory.adjust.approve',
                'purchases.manage', 'purchases.view',
                'reports.view',
            ],

            'staff_gudang' => [
                'dashboard.view',
                'products.view',
                'categories.view',  // needed to filter products by category
                'units.view',       // needed to select units on adjustments/purchases
                'suppliers.view',
                'inventory.view', 'inventory.adjust.request',
                'purchases.view',
            ],

            'staff_penjualan' => [
                'dashboard.view',
                'products.view',
                'categories.view',  // needed for product filter
                'units.view',       // needed to select unit on sales form
                'inventory.view',
                'customers.view', 'customers.manage',
                'sales.manage', 'sales.view', 'sales.invoice',
            ],

            'management' => [
                'dashboard.view',
                'products.view',
                'categories.view',
                'units.view',
                'inventory.view',
                'purchases.view',
                'sales.view',
                'reports.view',
            ],
        ];

        foreach ($roles as $roleName => $rolePerms) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->syncPermissions($rolePerms);
        }
    }
}
