ERP Gudang (sudah jalan; lanjutkan, JANGAN bangun ulang)

backend/: Laravel 10, SQLite, Sanctum cookie, Spatie Permission, maatwebsite/excel.
frontend/: Vite, React, TypeScript, Tailwind 4, TanStack Query.
API: app/Http/Controllers/Api, logika stok: app/Services, route: routes/api.php.
UI: src/features, src/services, src/hooks, src/types, src/components/ui. Bahasa Indonesia, nyaman di HP.

Aturan bisnis

Dua lokasi stok di stock_balances: gudang (quantity_base, avg_cost) dan pasar (market_quantity_base, market_avg_cost).
Pindah gudang <-> pasar BUKAN penjualan: tanpa omzet, HPP, atau faktur.
HPP = harga rata-rata lokasi asal, disimpan di sales_order_items.unit_cost saat posting.
Laba kotor = penjualan - HPP. Laba bersih = laba kotor - biaya operasional.
Uang dan jumlah dihitung dengan DecimalService/BCMath, bukan float.
Modal, laba, dan biaya hanya untuk permission finance.view.

Hemat kredit

Buka hanya file yang disebut di prompt, plus yang mutlak perlu. Jangan jelajahi repo.
Jangan baca vendor, node_modules, dist, src/mocks, composer.lock, package-lock.json.
Tanpa library baru, refactor, dokumentasi, atau test baru, kecuali diminta.
Edit bagian yang perlu saja, jangan tulis ulang file utuh.
Migration hanya menambah. Jangan ubah migration lama, jangan migrate:fresh/refresh (ada data asli).
Field tipe TypeScript baru dibuat opsional agar mock lama tetap lolos build.
Verifikasi sekali di akhir: php artisan test (backend) atau npm run build (frontend).
Gagal 2 kali dengan sebab sama: berhenti dan laporkan.
Jawaban akhir maksimal 5 baris.