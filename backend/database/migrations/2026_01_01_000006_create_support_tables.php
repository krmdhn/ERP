<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Konfigurasi perusahaan untuk faktur (PRD 13.2 / keputusan 3A)
        Schema::create('company_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->text('value')->nullable();
            $table->timestamps();
        });

        // Log sinkronisasi Google Sheets
        Schema::create('google_sheets_sync_logs', function (Blueprint $table) {
            $table->id();
            $table->enum('category', ['inventory', 'purchases', 'sales']);
            $table->enum('status', ['running', 'success', 'failed'])->default('running');
            $table->text('message')->nullable();
            $table->timestamp('started_at')->useCurrent();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('google_sheets_sync_logs');
        Schema::dropIfExists('company_settings');
    }
};
