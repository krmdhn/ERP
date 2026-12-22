<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expense_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->timestamps();
        });

        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('expense_category_id')->constrained()->restrictOnDelete();
            $table->date('date');
            $table->decimal('amount', 15, 2);
            $table->text('note')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['date']);
        });

        // Seed kategori awal
        $now = now();
        DB::table('expense_categories')->insert([
            ['name' => 'Gaji',             'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Sewa',             'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Listrik & Air',    'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Transportasi',     'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Lain-lain',        'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('expense_categories');
    }
};
