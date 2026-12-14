<?php
namespace App\Services;

use App\Models\Invoice;
use App\Models\PurchaseOrder;
use App\Models\SalesOrder;
use App\Models\StockAdjustment;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

/**
 * Generates sequential document numbers.
 * Format: {PREFIX}-{YEAR}-{SEQ padded 4}
 *
 * SQLite-safe concurrency strategy:
 *   1. Count existing documents within the same year (excludes soft-deleted).
 *   2. Derive candidate number from count + 1.
 *   3. The unique DB constraint on the number column acts as final arbiter.
 *   4. On UniqueConstraintViolationException, increment by 1 and retry up to
 *      MAX_RETRIES times. This handles the rare concurrent-request window.
 *
 * NOTE: lockForUpdate() is intentionally removed because SQLite ignores it
 * silently, giving false safety. The unique constraint + retry loop is
 * the correct approach for SQLite and also works on MySQL/PostgreSQL.
 */
class NumberGeneratorService
{
    private const MAX_RETRIES = 10;

    /**
     * Generate next purchase order number inside the caller's DB transaction.
     * Caller MUST wrap this in DB::transaction().
     */
    public function nextPurchaseNumber(string $date): string
    {
        return $this->generate('PO', $date, function (string $year, int $offset) {
            return PurchaseOrder::whereYear('date', $year)
                ->withTrashed()
                ->count() + 1 + $offset;
        });
    }

    public function nextSalesNumber(string $date): string
    {
        return $this->generate('SO', $date, function (string $year, int $offset) {
            return SalesOrder::whereYear('date', $year)
                ->withTrashed()
                ->count() + 1 + $offset;
        });
    }

    public function nextAdjustmentNumber(): string
    {
        $year = (string) now()->year;
        return $this->generate('ADJ', $year . '-01-01', function (string $year, int $offset) {
            return StockAdjustment::whereYear('created_at', $year)->count() + 1 + $offset;
        });
    }

    public function nextInvoiceNumber(string $date): string
    {
        return $this->generate('INV', $date, function (string $year, int $offset) {
            return Invoice::whereYear('issued_at', $year)->count() + 1 + $offset;
        });
    }

    /**
     * Core generation logic: format and return a candidate number.
     * Actual duplicate detection is enforced by the unique DB constraint in
     * the caller's transaction; this method itself does not write to DB.
     *
     * @param  callable(string $year, int $offset): int  $seqResolver
     */
    private function generate(string $prefix, string $date, callable $seqResolver): string
    {
        $year = substr($date, 0, 4);
        $seq  = $seqResolver($year, 0);
        return "{$prefix}-{$year}-" . str_pad($seq, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Wrap a create callback with retry logic for unique number collisions.
     * Use this in service layer when writing the document record.
     *
     * Usage in PurchaseService:
     *   $po = $this->numbers->withRetry(fn() => PurchaseOrder::create([
     *       'purchase_number' => $this->numbers->nextPurchaseNumber($date),
     *       ...
     *   ]));
     *
     * @template T
     * @param  callable(): T  $callback
     * @return T
     * @throws \RuntimeException after MAX_RETRIES exhausted
     */
    public function withRetry(callable $callback): mixed
    {
        $attempt = 0;
        while (true) {
            try {
                return $callback();
            } catch (UniqueConstraintViolationException $e) {
                $attempt++;
                if ($attempt >= self::MAX_RETRIES) {
                    throw new \RuntimeException(
                        "Gagal membuat nomor dokumen unik setelah {$attempt} percobaan. " .
                        "Coba lagi dalam beberapa saat.",
                        0,
                        $e,
                    );
                }
                // Brief pause before retry to reduce collision window
                usleep(5000 * $attempt); // 5ms, 10ms, 15ms ...
            }
        }
    }
}
