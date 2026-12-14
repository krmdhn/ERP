<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

class E2ESetupCommand extends Command
{
    protected $signature   = 'e2e:setup';
    protected $description = 'Reset and seed the E2E database (run before Playwright tests)';

    public function handle(): int
    {
        if (app()->environment('production')) {
            $this->error('This command cannot run in production.');
            return self::FAILURE;
        }

        $this->info('Setting up E2E database...');

        // Confirm we're on the E2E database (safety check)
        $db = config('database.connections.' . config('database.default') . '.database');
        if (!str_contains((string) $db, 'e2e')) {
            $this->error("Current database ({$db}) does not appear to be the E2E database.");
            $this->error('Run this command with APP_ENV=testing and DB_DATABASE=database/e2e.sqlite');
            return self::FAILURE;
        }

        $this->line('  Running migrate:fresh...');
        Artisan::call('migrate:fresh', ['--force' => true]);
        $this->line(Artisan::output());

        $this->line('  Seeding roles and permissions...');
        Artisan::call('db:seed', ['--class' => 'RolesAndPermissionsSeeder', '--force' => true]);

        $this->line('  Seeding E2E users...');
        Artisan::call('db:seed', ['--class' => 'E2EUserSeeder', '--force' => true]);

        $this->line('  Seeding E2E master data...');
        Artisan::call('db:seed', ['--class' => 'E2EMasterDataSeeder', '--force' => true]);

        $this->info('E2E database ready.');
        $this->line('Users available:');
        $this->table(
            ['Email', 'Password', 'Role'],
            [
                ['superadmin@e2e.test',  'E2eTest@123', 'super_admin'],
                ['admingudang@e2e.test', 'E2eTest@123', 'admin_gudang'],
                ['staffgudang@e2e.test', 'E2eTest@123', 'staff_gudang'],
                ['staffsales@e2e.test',  'E2eTest@123', 'staff_penjualan'],
                ['management@e2e.test',  'E2eTest@123', 'management'],
            ],
        );

        return self::SUCCESS;
    }
}
