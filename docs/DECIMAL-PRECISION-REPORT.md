# DECIMAL PRECISION REPORT

**Task:** §3 Decimal Arithmetic  
**Tanggal:** 2026-12-09  
**Status:** ✅ FIXED — BCMath diimplementasikan

---

## Root Cause

PHP float menggunakan IEEE 754 double precision. Contoh masalah:
```php
var_dump(0.1 + 0.2 === 0.3); // bool(false)
var_dump(1.1 + 2.2);         // float(3.3000000000000003)
```

Semua service menggunakan `*` dan `+` native float untuk subtotal dan total:
```php
// SEBELUM — tidak aman untuk uang
$subtotal = $item['quantity'] * $item['selling_price'];
$total += $subtotal;
```

---

## Perbaikan

### File baru: `app/Services/DecimalService.php`

BCMath wrapper dengan konstanta presisi:
- `MONEY_SCALE = 2` — harga, subtotal, total
- `QUANTITY_SCALE = 4` — jumlah, konversi stok

Method yang tersedia:
```php
DecimalService::moneyAdd($a, $b)        // bcadd, 2 dp
DecimalService::moneyMul($price, $qty)  // bcmul, rounded to 2 dp ROUND_HALF_UP
DecimalService::qtyMul($qty, $factor)   // bcmul, 4 dp
DecimalService::toMoney($value)         // normalize to '12500.00'
DecimalService::toQty($value)           // normalize to '10.0000'
DecimalService::moneyCmp($a, $b)        // bccomp, 2 dp
DecimalService::qtyCmp($a, $b)          // bccomp, 4 dp
```

### File diubah: `app/Services/SalesService.php`
```php
// SETELAH — BCMath
$qty      = DecimalService::toQty($item['quantity']);
$subtotal = DecimalService::moneyMul($sellingPrice, $qty);
$total    = DecimalService::moneyAdd($total, $subtotal);
```

### File diubah: `app/Services/PurchaseService.php`
```php
$qty      = DecimalService::toQty($item['quantity']);
$price    = DecimalService::toMoney($item['purchase_price']);
$subtotal = DecimalService::moneyMul($price, $qty);
$total    = DecimalService::moneyAdd($total, $subtotal);
```

### File diubah: `app/Services/InventoryService.php`
- `bcadd`/`bcsub` untuk mutasi stok balance
- `bccomp` untuk perbandingan stok (mencegah float equality issue)
- Komentar `lockForUpdate()` lama dihapus, diganti penjelasan arsitektur

---

## Verifikasi BCMath Tersedia

```
$ php -m | grep bcmath
bcmath  ✅
```

Tidak ada dependency baru — BCMath adalah PHP built-in extension.

---

## Hasil

```
3 × 0.10 = 0.30 (BCMath)   vs   0.30000000000000004 (float)
```

---

## Test Cases

| Test | Deskripsi | Hasil |
|---|---|---|
| `test_subtotal_uses_bcmath_not_float` | 3 × 0.10 = '0.30' exact | ✅ |
| `test_total_sums_multiple_items_precisely` | 10500 + 168000 = 178500 exact | ✅ |
| Semua test SalesFlowTest | Subtotal dan total dengan assertEqualsWithDelta | ✅ |
| Semua test PurchaseFlowTest | Total PO dengan BCMath | ✅ |

---

## Catatan

- API response tetap JSON number (float-safe untuk nilai 2 dp di JavaScript)
- Database menyimpan `decimal(15,2)` — presisi dijamin di DB level juga
- Frontend hanya menampilkan angka dari backend — tidak melakukan perhitungan resmi
