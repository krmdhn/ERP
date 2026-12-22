<?php

namespace Tests\Feature;

use App\Models\StockBalance;
use App\Models\StockMovement;
use App\Services\InventoryService;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * End-to-end: masuk stok, transfer ke pasar, jual dari pasar.
 * Filter product_id pada GET /api/inventory/stock.
 */
class MarketFlowTest extends TestCase
{
    use InteractsWithTenantData;

    public function test_market_full_flow(): void
    {
        // ── Setup ─────────────────────────────────────────────────────────────
        $admin    = $this->createUser('super_admin', ['email' => 'admin.mkt@test.local']);
        $product  = $this->createProductWithMaster(['sku' => 'MKT-001', 'name' => 'Produk Pasar']);
        $product2 = $this->createProductWithMaster(['sku' => 'MKT-002', 'name' => 'Produk Lain']);
        $this->actingAsApi($admin);

        $unitId = $product->base_unit_id;
        $inv    = app(InventoryService::class);

        // ── Masuk 10 pcs @ 1000 ───────────────────────────────────────────────
        \Illuminate\Support\Facades\DB::transaction(function () use ($inv, $product, $admin, $unitId) {
            $inv->increaseStock(
                productId:        $product->id,
                quantityBase:     10,
                referenceNumber:  'PO-TEST-0001',
                referenceType:    'purchase',
                quantity:         10,
                unitId:           $unitId,
                conversionFactor: 1,
                createdBy:        $admin->id,
                unitCostPcs:      '1000',
            );
        });

        // ── Masuk 10 pcs @ 2000 ───────────────────────────────────────────────
        \Illuminate\Support\Facades\DB::transaction(function () use ($inv, $product, $admin, $unitId) {
            $inv->increaseStock(
                productId:        $product->id,
                quantityBase:     10,
                referenceNumber:  'PO-TEST-0002',
                referenceType:    'purchase',
                quantity:         10,
                unitId:           $unitId,
                conversionFactor: 1,
                createdBy:        $admin->id,
                unitCostPcs:      '2000',
            );
        });

        // avg = (10*1000 + 10*2000) / 20 = 1500
        $balance = StockBalance::where('product_id', $product->id)->first();
        $this->assertEqualsWithDelta(20.0,   (float) $balance->quantity_base, 0.001, 'gudang sebelum transfer');
        $this->assertEqualsWithDelta(1500.0, (float) $balance->avg_cost,      0.001, 'avg sebelum transfer');

        // ── Transfer 5 pcs gudang → pasar ─────────────────────────────────────
        $response = $this->postJson('/api/inventory/market', [
            'product_id' => $product->id,
            'unit_id'    => $unitId,
            'quantity'   => 5,
            'direction'  => 'out',
            'notes'      => 'Bawa ke pasar',
        ]);
        $response->assertStatus(201);
        $referenceNumber = $response->json('referenceNumber');
        $this->assertNotNull($referenceNumber, 'referenceNumber harus terisi, bukan null');
        $this->assertStringStartsWith('PSR-', $referenceNumber);

        $balance->refresh();
        $this->assertEqualsWithDelta(15.0, (float) $balance->quantity_base,        0.001, 'gudang setelah transfer');
        $this->assertEqualsWithDelta(5.0,  (float) $balance->market_quantity_base, 0.001, 'pasar setelah transfer');

        // ── Jual 2 pcs dari pasar ─────────────────────────────────────────────
        $soResp = $this->postJson('/api/sales', [
            'date'     => now()->toDateString(),
            'location' => 'pasar',
            'post'     => true,
            'items'    => [[
                'product_id' => $product->id,
                'unit_id'    => $unitId,
                'quantity'   => 2,
            ]],
        ]);
        $soResp->assertStatus(201)
               ->assertJsonPath('data.location', 'pasar')
               ->assertJsonPath('data.status', 'COMPLETED');

        $balance->refresh();
        $this->assertEqualsWithDelta(15.0, (float) $balance->quantity_base,        0.001, 'gudang setelah jual');
        $this->assertEqualsWithDelta(3.0,  (float) $balance->market_quantity_base, 0.001, 'pasar setelah jual');

        // unit_cost harus avg pasar = 1500, bukan cost_price
        $soId   = $soResp->json('data.id');
        $soItem = \App\Models\SalesOrderItem::where('sales_order_id', $soId)->first();
        $this->assertEqualsWithDelta(1500.0, (float) $soItem->unit_cost, 0.001, 'unit_cost harus avg pasar');

        // laba = subtotal - cogs = (qty * harga_jual) - (qty * unit_cost * konversi)
        // harga_jual dari ProductPrice = 3500, qty=2 → subtotal=7000; cogs=2*1500*1=3000; laba=4000
        // (Tidak ada field laba di response, verifikasi via kalkulasi)
        $this->assertEqualsWithDelta(7000.0, (float) $soResp->json('data.totalAmount'), 0.001, 'total jual');

        // ── Filter product_id di GET /api/inventory/stock ─────────────────────
        $stockResp = $this->getJson('/api/inventory/stock?product_id=' . $product->id);
        $stockResp->assertStatus(200);
        $items = $stockResp->json('items');
        $this->assertCount(1, $items, 'Harus hanya 1 produk sesuai filter product_id');
        $this->assertSame($product->id, $items[0]['productId']);

        // Pastikan produk lain tidak ikut masuk
        $stockResp2 = $this->getJson('/api/inventory/stock?product_id=' . $product2->id);
        $items2     = $stockResp2->json('items');
        $this->assertCount(1, $items2);
        $this->assertSame($product2->id, $items2[0]['productId']);

        // ── Biaya operasional 500, verifikasi netProfit di laporan profit ──────
        // laba kotor bulan ini = 7000 (revenue) - 3000 (cogs) = 4000
        // biaya 500 → netProfit = 4000 - 500 = 3500
        $catResp = $this->getJson('/api/expense-categories');
        $catResp->assertStatus(200);
        $catId = collect($catResp->json('data'))->firstWhere('name', 'Lain-lain')['id'];

        $expResp = $this->postJson('/api/expenses', [
            'expense_category_id' => $catId,
            'date'                => now()->toDateString(),
            'amount'              => 500,
            'note'                => 'Ongkos kirim',
        ]);
        $expResp->assertStatus(201);
        $this->assertEqualsWithDelta(500.0, (float) $expResp->json('data.amount'), 0.001);

        $profitResp = $this->getJson('/api/reports/profit');
        $profitResp->assertStatus(200);
        $profitData = $profitResp->json('data');

        $this->assertEqualsWithDelta(500.0,  (float) $profitData['totalExpenses'],  0.001, 'totalExpenses');
        $this->assertEqualsWithDelta(3500.0, (float) $profitData['totalNetProfit'], 0.001, 'totalNetProfit');

        // expensesByCategory harus memuat Lain-lain = 500
        $this->assertArrayHasKey('Lain-lain', $profitData['expensesByCategory']);
        $this->assertEqualsWithDelta(500.0, (float) $profitData['expensesByCategory']['Lain-lain'], 0.001);

        // rows per bulan juga harus punya expenses & netProfit
        $monthRow = collect($profitData['rows'])->first();
        $this->assertArrayHasKey('expenses',  $monthRow);
        $this->assertArrayHasKey('netProfit', $monthRow);
        $this->assertEqualsWithDelta(500.0,  (float) $monthRow['expenses'],  0.001);
        $this->assertEqualsWithDelta(3500.0, (float) $monthRow['netProfit'], 0.001);
    }
}
