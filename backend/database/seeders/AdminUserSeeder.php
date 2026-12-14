<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Creates the initial super_admin account for first-time setup.
 *
 * SECURITY: The default credential below is for DEVELOPMENT ONLY.
 * Change the password immediately after first login in any shared or
 * production environment. The email and password can be overridden
 * via ADMIN_EMAIL / ADMIN_PASSWORD env variables for bootstrap automation.
 *
 * Uses firstOrCreate so re-running the seeder does NOT reset an existing
 * admin's password.
 */
class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email    = env('ADMIN_EMAIL',    'admin@erp-gudang.local');
        $password = env('ADMIN_PASSWORD', 'Admin@1234!');

        if ($this->command) {
            $this->command->warn(
                "AdminUserSeeder: using email={$email}. " .
                "Change the password immediately after first login."
            );
        }

        $admin = User::firstOrCreate(
            ['email' => $email],
            [
                'name'     => 'Super Admin',
                'password' => Hash::make($password),
                'status'   => 'active',
            ],
        );

        $admin->assignRole('super_admin');
    }
}
