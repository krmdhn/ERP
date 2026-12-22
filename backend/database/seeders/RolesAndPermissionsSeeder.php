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

        // ── Admin permissions ────────────────────────────────────────────────
        $adminPermissions = [
            'dashboard.view',
            'products.view',
            'categories.view',
            'units.view',
            'inventory.view',
            'customers.view',
            'customers.manage',
            'sales.view',
            'sales.manage',
            'sales.invoice',
            'reports.view',
        ];

        // ── super_admin: semua admin + write access + finance.view ───────────
        $superAdminPermissions = array_merge($adminPermissions, [
            'users.manage',
            'products.manage',
            'categories.manage',
            'units.manage',
            'suppliers.view',
            'suppliers.manage',
            'inventory.adjust.request',
            'inventory.adjust.approve',
            'purchases.view',
            'purchases.manage',
            'integrations.manage',
            'finance.view',   // harga modal / avg_cost — super_admin only
        ]);

        $allPermissions = array_unique(array_merge($adminPermissions, $superAdminPermissions));

        foreach ($allPermissions as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
        }

        // ── Hapus role yang sudah tidak ada ───────────────────────────────────
        Role::whereNotIn('name', ['super_admin', 'admin'])->delete();

        $roles = [
            'super_admin' => $superAdminPermissions,
            'admin'       => $adminPermissions,
        ];

        foreach ($roles as $roleName => $rolePerms) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->syncPermissions($rolePerms);
        }
    }
}
