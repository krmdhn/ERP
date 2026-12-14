<?php

/**
 * E2E database bootstrap script.
 * Run once before starting the E2E test server:
 *   php setup-e2e-db.php
 *
 * Creates a fresh e2e.sqlite, runs all migrations, and seeds:
 *   - Roles + permissions
 *   - One user per role (predictable credentials for Playwright)
 *   - Master data: categories, units, suppliers, customers, products with prices
 */

$envFile = __DIR__ . '/.env.e2e';
if (!file_exists($envFile)) {
    echo "ERROR: .env.e2e not found\n";
    exit(1);
}

// Load .env.e2e
foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    if (str_starts_with(trim($line), '#') || !str_contains($line, '=')) continue;
    [$key, $value] = explode('=', $line, 2);
    $_ENV[trim($key)] = trim($value, '"\'');
    putenv(trim($key) . '=' . trim($value, '"\''));
}

// Point to .env.e2e for artisan
$dbPath = __DIR__ . '/database/e2e.sqlite';
if (file_exists($dbPath)) {
    unlink($dbPath);
    echo "Removed old e2e.sqlite\n";
}
touch($dbPath);
echo "Created fresh e2e.sqlite\n";

// Run artisan with --env=e2e equivalent by passing env var
$php = PHP_BINARY;
$artisan = __DIR__ . '/artisan';

function run(string $php, string $artisan, string $cmd, string $env): void {
    $full = "{$php} {$artisan} {$cmd} 2>&1";
    putenv("APP_ENV=testing");
    $output = shell_exec($full);
    echo "  $ {$cmd}\n  " . trim($output) . "\n";
}

// We need to override DB for artisan — write a temp .env
$tempEnv = __DIR__ . '/.env.e2e.tmp';
copy($envFile, $tempEnv);
$origEnv = __DIR__ . '/.env';
$origBackup = $origEnv . '.pre-e2e';

echo "\nRunning migrations on e2e.sqlite...\n";
copy($origEnv, $origBackup);
copy($envFile, $origEnv);

run($php, $artisan, 'migrate:fresh --force --no-interaction', 'testing');
run($php, $artisan, 'db:seed --class=RolesAndPermissionsSeeder --force --no-interaction', 'testing');
run($php, $artisan, 'db:seed --class=E2EUserSeeder --force --no-interaction', 'testing');
run($php, $artisan, 'db:seed --class=E2EMasterDataSeeder --force --no-interaction', 'testing');

// Restore original .env
copy($origBackup, $origEnv);
unlink($origBackup);
unlink($tempEnv);

echo "\nE2E database ready. Start the server with:\n";
echo "  php artisan serve --port=8001\n";
echo "  (while .env points to e2e.sqlite)\n";
