<?php

namespace App\Services;

use App\Models\ProductPrice;

/**
 * Resolves the authoritative selling price for a product+unit combination
 * on a given transaction date.
 *
 * Rules (PRD §6.9 / task requirement §2):
 *   1. Price source: product_prices table, price_type='sale'.
 *   2. Effective price = latest record where effective_date <= transaction date.
 *   3. If no price exists for the requested unit on that date → exception.
 *   4. Price is returned as string (BCMath-compatible) to avoid float loss.
 *
 * The calling service stores the resolved price as a snapshot so that future
 * master-price changes do not affect historical transactions.
 */
class PriceResolverService
{
    /**
     * Resolve the sale price for a product/unit on a given date.
     *
     * @param  int     $productId
     * @param  int     $unitId
     * @param  string  $date  ISO date string 'Y-m-d'
     * @return string  Decimal string, e.g. "12500.00"
     *
     * @throws \InvalidArgumentException when no price record exists
     */
    public function resolveSalePrice(int $productId, int $unitId, string $date): string
    {
        $price = ProductPrice::where('product_id', $productId)
            ->where('unit_id', $unitId)
            ->where('price_type', 'sale')
            ->whereDate('effective_date', '<=', $date)
            ->orderByDesc('effective_date')
            ->orderByDesc('id')      // tiebreak: latest record wins
            ->value('amount');

        if ($price === null) {
            // Try to give a helpful error: check if any price exists at all for this product+unit
            $anyPrice = ProductPrice::where('product_id', $productId)
                ->where('unit_id', $unitId)
                ->where('price_type', 'sale')
                ->exists();

            if ($anyPrice) {
                throw new \InvalidArgumentException(
                    "Belum ada harga jual yang berlaku untuk produk dan satuan ini pada tanggal {$date}. " .
                    "Periksa tanggal efektif harga di master produk."
                );
            }

            throw new \InvalidArgumentException(
                "Harga jual belum dikonfigurasi untuk produk dan satuan ini. " .
                "Tambahkan harga jual di master produk terlebih dahulu."
            );
        }

        // Return as numeric string — caller uses bcmath
        return number_format((float) $price, 2, '.', '');
    }
}
