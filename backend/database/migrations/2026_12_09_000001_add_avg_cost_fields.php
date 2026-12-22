<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tambah kolom harga modal metode rata-rata bergerak.
 * Jangan ubah migration lama — migration ini additive.
 */
return new class extends Migration
{
    public function up(): void
    {
        // stock_balances: avg_cost = harga modal rata-rata per pcs (satuan dasar)
        Schema::table('stock_balances', function (Blueprint $table) {
            $table->decimal('avg_cost', 15, 4)->default(0)->after('quantity_base');
        });

        // stock_movements: unit_cost = harga modal per pcs saat IN, supplier_id opsional
        Schema::table('stock_movements', function (Blueprint $table) {
            $table->decimal('unit_cost', 15, 4)->nullable()->after('quantity_base');
            $table->foreignId('supplier_id')->nullable()->after('unit_cost')
                  ->constrained('suppliers')->nullOnDelete();
        });

        // sales_order_items: unit_cost = snapshot avg_cost saat penjualan diposting
        Schema::table('sales_order_items', function (Blueprint $table) {
            $table->decimal('unit_cost', 15, 4)->nullable()->after('subtotal');
        });
    }

    public function down(): void
    {
        Schema::table('sales_order_items', function (Blueprint $table) {
            $table->dropColumn('unit_cost');
        });

        Schema::table('stock_movements', function (Blueprint $table) {
            $table->dropForeign(['supplier_id']);
            $table->dropColumn(['unit_cost', 'supplier_id']);
        });

        Schema::table('stock_balances', function (Blueprint $table) {
            $table->dropColumn('avg_cost');
        });
    }
};
