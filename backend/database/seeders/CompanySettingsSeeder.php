<?php

namespace Database\Seeders;

use App\Models\CompanySetting;
use Illuminate\Database\Seeder;

/**
 * Company settings seeder (PRD 13.2).
 * Nilai diambil dari .env agar tidak ada data perusahaan di dalam kode.
 * Jalankan ulang seeder setiap kali nilai .env diperbarui:
 *   php artisan db:seed --class=CompanySettingsSeeder --force
 */
class CompanySettingsSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            'company_name'           => env('COMPANY_NAME'),
            'company_address'        => env('COMPANY_ADDRESS'),
            'company_phone'          => env('COMPANY_PHONE'),
            'company_email'          => env('COMPANY_EMAIL'),
            'company_npwp'           => env('COMPANY_NPWP'),
            'company_logo_path'      => env('COMPANY_LOGO_PATH'),
            'invoice_prefix'         => env('INVOICE_NUMBER_PREFIX', 'INV'),
            'invoice_tax_enabled'    => env('INVOICE_TAX_ENABLED', 'false'),
            'invoice_tax_rate'       => env('INVOICE_TAX_RATE', '0'),
        ];

        foreach ($settings as $key => $value) {
            CompanySetting::updateOrCreate(
                ['key'   => $key],
                ['value' => $value],
            );
        }
    }
}
