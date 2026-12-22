<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tambah kolom pasar:
 *   stock_balances   : market_quantity_base, market_avg_cost
 *   stock_movements  : location
 *   sales_orders     : location
 *
 * Backfill market_quantity_base & market_avg_cost dari movement PSR-* (reference_type = 'adjustment').
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stock_balances', function (Blueprint $table) {
            $table->decimal('market_quantity_base', 15, 4)->default(0)->after('avg_cost');
            $table->decimal('market_avg_cost', 15, 4)->default(0)->after('market_quantity_base');
        });

        Schema::table('stock_movements', function (Blueprint $table) {
            $table->string('location', 10)->default('gudang')->after('description');
        });

        Schema::table('sales_orders', function (Blueprint $table) {
            $table->string('location', 10)->default('gudang')->after('notes');
        });

        // ── Backfill market stock from PSR-* movements ────────────────────────
        // market_quantity_base = SUM(OUT qty_base) - SUM(RETURN qty_base) for PSR- movements
        // market_avg_cost      = avg_cost of that product's stock_balance (best proxy)
        $rows = DB::table('stock_movements')
            ->where('reference_type', 'adjustment')
            ->where('reference_number', 'like', 'PSR-%')
            ->select('product_id', 'movement_type', DB::raw('SUM(quantity_base) as total_qty'))
            ->groupBy('product_id', 'movement_type')
            ->get();

        $byProduct = [];
        foreach ($rows as $row) {
            $pid = $row->product_id;
            if (! isset($byProduct[$pid])) {
                $byProduct[$pid] = ['out' => 0, 'return' => 0];
            }
            if ($row->movement_type === 'OUT') {
                $byProduct[$pid]['out'] = (float) $row->total_qty;
            } elseif ($row->movement_type === 'RETURN') {
                $byProduct[$pid]['return'] = (float) $row->total_qty;
            }
        }

        foreach ($byProduct as $productId => $qty) {
            $marketQty = max(0, $qty['out'] - $qty['return']);
            if ($marketQty <= 0) continue;

            $avgCost = DB::table('stock_balances')
                ->where('product_id', $productId)
                ->value('avg_cost') ?? 0;

            DB::table('stock_balances')
                ->where('product_id', $productId)
                ->update([
                    'market_quantity_base' => $marketQty,
                    'market_avg_cost'      => $avgCost,
                ]);
        }

        // Label movement PSR-* yang sudah ada sebagai location='pasar'
        DB::table('stock_movements')
            ->where('reference_type', 'adjustment')
            ->where('reference_number', 'like', 'PSR-%')
            ->update(['location' => 'pasar']);
    }

    public function down(): void
    {
        Schema::table('sales_orders', function (Blueprint $table) {
            $table->dropColumn('location');
        });
        Schema::table('stock_movements', function (Blueprint $table) {
            $table->dropColumn('location');
        });
        Schema::table('stock_balances', function (Blueprint $table) {
            $table->dropColumn(['market_quantity_base', 'market_avg_cost']);
        });
    }
};
