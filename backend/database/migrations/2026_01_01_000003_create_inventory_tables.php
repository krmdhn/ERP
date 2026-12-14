<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Satu baris per produk; quantity selalu dalam satuan dasar
        Schema::create('stock_balances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->unique()->constrained()->cascadeOnDelete();
            $table->decimal('quantity_base', 15, 4)->default(0);
            $table->timestamp('updated_at')->useCurrent();
        });

        // Ledger semua pergerakan stok
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->string('reference_number', 30)->index();
            $table->enum('reference_type', ['purchase', 'sales', 'adjustment']);
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->enum('movement_type', ['IN', 'OUT', 'ADJUSTMENT', 'RETURN']);
            $table->decimal('quantity', 15, 4);
            $table->foreignId('unit_id')->constrained()->restrictOnDelete();
            $table->decimal('conversion_factor', 15, 4);
            $table->decimal('quantity_base', 15, 4);
            $table->text('description')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['product_id', 'created_at']);
        });

        // Penyesuaian stok: staff ajukan, admin setujui
        Schema::create('stock_adjustments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->decimal('current_system_stock', 15, 4);
            $table->decimal('physical_count', 15, 4);
            $table->decimal('difference', 15, 4);
            $table->string('reason');
            $table->text('description')->nullable();
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->foreignId('requested_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_adjustments');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('stock_balances');
    }
};
