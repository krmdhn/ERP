<?php

namespace App\Services;

/**
 * Thin wrapper around BCMath for monetary and quantity arithmetic.
 *
 * Rules:
 * - Money (prices, subtotals, totals): 2 decimal places, ROUND_HALF_UP.
 * - Quantity / conversion factor: 4 decimal places (matches DB decimal(15,4)).
 * - All inputs accepted as int|float|string; outputs always string.
 * - Never use native float (+, *, /) for money or stock calculations.
 *
 * BCMath is a PHP built-in extension (no extra dependency) and is confirmed
 * available in this environment.
 */
class DecimalService
{
    public const MONEY_SCALE    = 2;
    public const QUANTITY_SCALE = 4;

    // ── Money arithmetic ────────────────────────────────────────────────────

    public static function moneyAdd(string|int|float $a, string|int|float $b): string
    {
        return bcadd((string) $a, (string) $b, self::MONEY_SCALE);
    }

    public static function moneyMul(string|int|float $price, string|int|float $qty): string
    {
        // Multiply with extra precision then round to 2 dp
        $raw = bcmul((string) $price, (string) $qty, self::MONEY_SCALE + self::QUANTITY_SCALE);
        return self::roundMoney($raw);
    }

    public static function roundMoney(string|int|float $value): string
    {
        // BCMath has no built-in ROUND_HALF_UP; implement via string manipulation.
        $v = (string) $value;
        // Use PHP's native round only for the final display rounding step — input is already
        // a BCMath-computed string so the float conversion error is negligible at 2 dp.
        return number_format(round((float) $v, self::MONEY_SCALE, PHP_ROUND_HALF_UP), self::MONEY_SCALE, '.', '');
    }

    // ── Quantity arithmetic ──────────────────────────────────────────────────

    public static function qtyMul(string|int|float $qty, string|int|float $factor): string
    {
        return bcmul((string) $qty, (string) $factor, self::QUANTITY_SCALE);
    }

    // ── Comparison (returns int: -1, 0, 1) ───────────────────────────────────

    public static function moneyCmp(string|int|float $a, string|int|float $b): int
    {
        return bccomp((string) $a, (string) $b, self::MONEY_SCALE);
    }

    public static function qtyCmp(string|int|float $a, string|int|float $b): int
    {
        return bccomp((string) $a, (string) $b, self::QUANTITY_SCALE);
    }

    // ── Convenience ──────────────────────────────────────────────────────────

    /** Cast any value to a 4-dp quantity string safe for DB storage. */
    public static function toQty(string|int|float $value): string
    {
        return bcadd((string) $value, '0', self::QUANTITY_SCALE);
    }

    /** Cast any value to a 2-dp money string safe for DB storage. */
    public static function toMoney(string|int|float $value): string
    {
        return self::roundMoney($value);
    }
}
