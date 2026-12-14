# Integrated Warehouse ERP — Frontend

Frontend untuk aplikasi manajemen gudang berbasis web (lihat `PRD.md` untuk
spesifikasi lengkap). Dibangun dengan React + TypeScript (strict) + Vite,
styling dengan Tailwind CSS v4.

## Persyaratan

- Node.js 20+ (direkomendasikan versi LTS terbaru)
- npm

## Menjalankan Proyek

```bash
# 1. Install dependencies
npm install

# 2. Salin konfigurasi environment (tidak ada secret di frontend)
cp .env.example .env

# 3. Development server
npm run dev

# 4. Unit tests (Vitest, sekali jalan — bukan watch)
npm test

# 5. Lint (oxlint)
npm run lint

# 6. Production build
npm run build
```

## Struktur

- `src/components/ui` — komponen dasar (Button, Input, Select, Badge, Modal, dll.)
- `src/components/layout`, `src/components/shared` — komponen layout & bersama
- `src/features` — modul fitur (diimplementasikan fase berikutnya)
- `src/lib` — utilitas murni (formater Rupiah, tanggal, angka)
- `src/config` — parsing environment yang typed
- `src/api`, `src/services`, `src/mocks`, `src/types`, `src/hooks`, `src/routes`

## Environment

| Variabel         | Keterangan                                            |
| ---------------- | ----------------------------------------------------- |
| `VITE_API_BASE_URL` | Base URL Laravel REST API (kosong = belum dikonfigurasi) |
| `VITE_USE_MOCK`  | Mode mock, opt-in eksplisit; selalu `false` di production |

Tidak ada secret/credential yang boleh ditempatkan di environment frontend.
