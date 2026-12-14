<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\ProductUnit;
use App\Models\StockBalance;
use App\Models\Supplier;
use App\Models\Unit;
use Illuminate\Database\Seeder;

/**
 * Deterministic master data for E2E tests.
 *
 * Products created with known conversion factors and prices so test
 * assertions can be exact (not approximate).
 *
 * Key product for E2E:
 *   SKU: E2E-AMN-001  Air Mineral 600 ml
 *   Base unit: pcs (factor 1)
 *   Unit "lusin" (factor 12) → 1 lusin = 12 pcs
 *   Unit "dus"   (factor 48) → 1 dus   = 48 pcs
 *   Sale price/pcs:   3000
 *   Sale price/lusin: 34000
 *   Sale price/dus:   130000
 */
class E2EMasterDataSeeder extends Seeder
{
    public function run(): void
    {
        // ── Categories ──────────────────────────────────────────────────────
        $catMinuman = Category::firstOrCreate(['name' => 'Minuman'],    ['description' => 'Air, kopi, teh']);
        $catMakanan = Category::firstOrCreate(['name' => 'Makanan'],    ['description' => 'Produk makanan']);

        // ── Units ────────────────────────────────────────────────────────────
        $pcs   = Unit::firstOrCreate(['abbreviation' => 'pcs'],   ['name' => 'Pieces']);
        $lusin = Unit::firstOrCreate(['abbreviation' => 'lusin'], ['name' => 'Lusin']);
        $dus   = Unit::firstOrCreate(['abbreviation' => 'dus'],   ['name' => 'Dus']);
        $kg    = Unit::firstOrCreate(['abbreviation' => 'kg'],    ['name' => 'Kilogram']);

        // ── Suppliers ────────────────────────────────────────────────────────
        Supplier::firstOrCreate(['name' => 'PT Sumber E2E'], [
            'contact_person' => 'E2E Contact',
            'phone'          => '021-E2E-TEST',
            'address'        => 'Jl. E2E No. 1, Test City',
            'status'         => 'active',
        ]);

        // ── Customers ────────────────────────────────────────────────────────
        Customer::firstOrCreate(['name' => 'Toko E2E Jaya'], [
            'phone'   => '021-E2E-CUST',
            'address' => 'Jl. E2E Buyer No. 2, Test City',
            'status'  => 'active',
        ]);

        // ── Products ─────────────────────────────────────────────────────────

        // Product 1: Air Mineral — the main E2E test product
        $p1 = Product::firstOrCreate(['sku' => 'E2E-AMN-001'], [
            'name'          => 'Air Mineral 600ml (E2E)',
            'category_id'   => $catMinuman->id,
            'base_unit_id'  => $pcs->id,
            'minimum_stock' => 120,
            'description'   => 'E2E test product - do not use in production',
            'status'        => 'active',
        ]);
        StockBalance::firstOrCreate(['product_id' => $p1->id], ['quantity_base' => '0.0000']);

        // Units for p1
        ProductUnit::firstOrCreate(['product_id' => $p1->id, 'unit_id' => $pcs->id],   ['conversion_factor' => '1.0000']);
        ProductUnit::firstOrCreate(['product_id' => $p1->id, 'unit_id' => $lusin->id], ['conversion_factor' => '12.0000']);
        ProductUnit::firstOrCreate(['product_id' => $p1->id, 'unit_id' => $dus->id],   ['conversion_factor' => '48.0000']);

        $today = now()->toDateString();
        // Sale prices
        ProductPrice::firstOrCreate(
            ['product_id' => $p1->id, 'unit_id' => $pcs->id,   'price_type' => 'sale'],
            ['amount' => '3000.00', 'effective_date' => $today],
        );
        ProductPrice::firstOrCreate(
            ['product_id' => $p1->id, 'unit_id' => $lusin->id, 'price_type' => 'sale'],
            ['amount' => '34000.00', 'effective_date' => $today],
        );
        ProductPrice::firstOrCreate(
            ['product_id' => $p1->id, 'unit_id' => $dus->id,   'price_type' => 'sale'],
            ['amount' => '130000.00', 'effective_date' => $today],
        );
        // Purchase prices
        ProductPrice::firstOrCreate(
            ['product_id' => $p1->id, 'unit_id' => $pcs->id,   'price_type' => 'purchase'],
            ['amount' => '2200.00', 'effective_date' => $today],
        );
        ProductPrice::firstOrCreate(
            ['product_id' => $p1->id, 'unit_id' => $dus->id,   'price_type' => 'purchase'],
            ['amount' => '95000.00', 'effective_date' => $today],
        );

        // Product 2: Mi Instan
        $p2 = Product::firstOrCreate(['sku' => 'E2E-MIE-001'], [
            'name'          => 'Mi Instan Goreng (E2E)',
            'category_id'   => $catMakanan->id,
            'base_unit_id'  => $pcs->id,
            'minimum_stock' => 240,
            'status'        => 'active',
        ]);
        StockBalance::firstOrCreate(['product_id' => $p2->id], ['quantity_base' => '0.0000']);
        ProductUnit::firstOrCreate(['product_id' => $p2->id, 'unit_id' => $pcs->id], ['conversion_factor' => '1.0000']);
        ProductPrice::firstOrCreate(
            ['product_id' => $p2->id, 'unit_id' => $pcs->id, 'price_type' => 'sale'],
            ['amount' => '3500.00', 'effective_date' => $today],
        );
        ProductPrice::firstOrCreate(
            ['product_id' => $p2->id, 'unit_id' => $pcs->id, 'price_type' => 'purchase'],
            ['amount' => '2600.00', 'effective_date' => $today],
        );
    }
}
