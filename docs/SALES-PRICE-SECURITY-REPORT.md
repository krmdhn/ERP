# SALES PRICE SECURITY REPORT

**Task:** §2 Backend Price Authority  
**Tanggal:** 2026-12-09  
**Status:** ✅ FIXED — terverifikasi 7 test lulus

---

## Root Cause

`SalesOrderController` sebelumnya menerima `selling_price` dari request frontend:

```php
// SEBELUM — tidak aman
'items.*.selling_price' => ['required', 'numeric', 'min:0'],
```

Dan `SalesService` langsung memakai nilai tersebut:
```php
$subtotal = $item['quantity'] * $item['selling_price']; // dari browser
```

Ini memungkinkan manipulasi harga dari browser — user bisa kirim `"selling_price": 1` untuk beli dengan harga 1 Rupiah.

---

## Perbaikan

### Backend

**File baru: `app/Services/PriceResolverService.php`**
- Resolve harga jual dari `product_prices` tabel
- Gunakan `price_type = 'sale'`
- Ambil harga terbaru dengan `effective_date <= tanggal_transaksi` (descending sort)
- Jika tidak ada harga → throw `InvalidArgumentException` → HTTP 422

**File diubah: `app/Services/SalesService.php`**
- Inject `PriceResolverService`
- Hapus `$item['selling_price']` dari semua perhitungan
- `selling_price` disimpan sebagai **snapshot** dari master — perubahan harga master tidak mempengaruhi transaksi lama
- Semua arithmetic via `DecimalService` (BCMath)

**File diubah: `app/Http/Controllers/Api/Sales/SalesOrderController.php`**
- Hapus `'items.*.selling_price'` dari validasi request
- Komentar eksplisit: `// selling_price NOT accepted — backend resolves from product_prices`

### Frontend

**File diubah: `src/services/salesService.ts`**
- API adapter: hapus `selling_price` dari body request
- Mock adapter: resolve harga dari `productPrices` array (sama dengan logika backend)

**File diubah: `src/features/sales/SalesFormPage.tsx`**
- Hapus input field "Harga Jual" yang bisa diubah user
- Tampilkan harga dari `ProductDetail.prices` sebagai **preview informatif** saja
- Label: "Harga yang ditampilkan adalah preview dari master produk. Harga efektif dikonfirmasi backend."
- Form hanya kirim: `product_id`, `unit_id`, `quantity`

**File diubah: `src/types/index.ts`**
- `SalesItemInput.sellingPrice` dihapus — komentar: `// sellingPrice intentionally omitted`

---

## Aturan yang Dipenuhi

| Aturan | Status |
|---|---|
| Frontend kirim product_id, unit_id, quantity saja | ✅ |
| Backend cari harga dari `product_prices` | ✅ |
| Harga berlaku berdasarkan `effective_date <= tanggal` | ✅ |
| `price_type = 'sale'` | ✅ |
| Harga disimpan sebagai snapshot | ✅ |
| Perubahan harga master tidak ubah transaksi lama | ✅ |
| Transaksi ditolak jika tidak ada harga (422 + pesan jelas) | ✅ |
| Frontend tidak bisa override harga | ✅ |

---

## Test Cases

| Test | File | Hasil |
|---|---|---|
| Harga diselesaikan dari master, bukan request | `SalesPriceAuthorityTest` | ✅ |
| Frontend tidak bisa inject `selling_price=1` | `SalesPriceAuthorityTest` | ✅ |
| Transaksi ditolak jika tidak ada harga | `SalesPriceAuthorityTest` | ✅ |
| Harga efektif berdasarkan tanggal (bukan harga masa depan) | `SalesPriceAuthorityTest` | ✅ |
| Snapshot harga bertahan setelah harga master berubah | `SalesPriceAuthorityTest` | ✅ |
| Mock: resolve dari `productPrices` bukan input | `transactions.test.ts` | ✅ |
| Mock: tolak jika tidak ada harga dikonfigurasi | `transactions.test.ts` | ✅ |
| Mock: gunakan harga sesuai tanggal efektif | `transactions.test.ts` | ✅ |
