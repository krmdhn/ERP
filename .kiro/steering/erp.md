ERP Gudang (sudah jalan: LANJUTKAN, jangan bangun ulang)

backend/: Laravel 10, SQLite, Sanctum cookie, Spatie Permission, maatwebsite/excel. frontend/: Vite, React, TypeScript, Tailwind 4, TanStack Query. API: backend/app/Http/Controllers/Api, stok: app/Services, route: routes/api.php. UI: frontend/src/{features,services,hooks,types,components}. Bahasa Indonesia, nyaman di HP.

Aturan bisnis
Dua lokasi di stock_balances: gudang (quantity_base, avg_cost), pasar (market_quantity_base, market_avg_cost).
Pindah gudang <-> pasar BUKAN penjualan.
Laba bersih = penjualan - HPP - biaya operasional. Hitung uang dengan BCMath/DecimalService.
super_admin = punya permission finance.view. admin = tidak punya.
admin hanya boleh: input penjualan PASAR, dan MELIHAT produk, barang masuk pasar, stok pasar, penjualan pasar.
admin tidak boleh menerima data modal, laba, biaya, atau stok gudang. Wajib ditegakkan di backend.
Hemat kredit
Buka hanya file yang disebut di prompt, plus yang mutlak perlu. Jangan jelajahi repo.
Jangan baca vendor, node_modules, dist, src/mocks, *.lock, package-lock.json.
Tanpa library baru, refactor, dokumentasi, atau test baru, kecuali diminta.
Edit bagian yang perlu saja. Jangan tulis ulang file utuh.
Jangan ubah migration lama, jangan migrate:fresh/refresh, jangan ubah database (ada data asli).
Field/prop TypeScript baru dibuat opsional agar mock lama tetap lolos build.
Verifikasi sekali di akhir. Gagal 2 kali dengan sebab sama: berhenti dan laporkan.
Jawaban akhir maksimal 5 baris.