<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Creates one deterministic user per role for Playwright E2E tests.
 * Credentials are only used in the isolated e2e.sqlite database.
 *
 * Email pattern:  {role}@e2e.test
 * Password:       E2eTest@123   (all roles)
 */
class E2EUserSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('E2eTest@123');

        $users = [
            ['email' => 'superadmin@e2e.test',    'name' => 'E2E Super Admin',    'role' => 'super_admin'],
            ['email' => 'admingudang@e2e.test',   'name' => 'E2E Admin Gudang',   'role' => 'admin_gudang'],
            ['email' => 'staffgudang@e2e.test',   'name' => 'E2E Staff Gudang',   'role' => 'staff_gudang'],
            ['email' => 'staffsales@e2e.test',    'name' => 'E2E Staff Penjualan','role' => 'staff_penjualan'],
            ['email' => 'management@e2e.test',    'name' => 'E2E Management',     'role' => 'management'],
        ];

        foreach ($users as $u) {
            $user = User::firstOrCreate(
                ['email' => $u['email']],
                ['name' => $u['name'], 'password' => $password, 'status' => 'active'],
            );
            $user->syncRoles([$u['role']]);
        }
    }
}
