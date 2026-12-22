<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Unit;
use Illuminate\Database\Seeder;

/**
 * Seeds the three fixed units (pcs, lusin, kodi), one default category,
 * and one default customer used as walk-in / general customer.
 */
class CoreDataSeeder extends Seeder
{
    public function run(): void
    {
        // ── Units ────────────────────────────────────────────────────────────
        Unit::firstOrCreate(['abbreviation' => 'pcs'],   ['name' => 'Pieces']);
        Unit::firstOrCreate(['abbreviation' => 'lusin'], ['name' => 'Lusin']);
        Unit::firstOrCreate(['abbreviation' => 'kodi'],  ['name' => 'Kodi']);

        // ── Default category ─────────────────────────────────────────────────
        Category::firstOrCreate(['name' => 'Umum'], ['description' => 'Kategori umum']);

        // ── Default customer ─────────────────────────────────────────────────
        Customer::firstOrCreate(
            ['name' => 'Pelanggan Umum'],
            ['status' => 'active'],
        );
    }
}
