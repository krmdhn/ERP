<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\ProductUnit;
use App\Models\SalesOrder;
use App\Models\SalesOrderItem;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * SalesService — creates, posts, and cancels sales orders.
 *
 * Price authority (task §2):
 *   - selling_price is NEVER accepted from the frontend request.
 *   - PriceResolverService determines the authoritative price from
 *     product_prices (price_type='sale') based on the transaction date.
 *   - The resolved price is stored as a snapshot; future master-price
 *     changes do not affect historical transactions.
 *   - If no price exists for a product+unit on the transaction date,
 *     the transaction is rejected with a clear validation error.
 *
 * Decimal arithmetic (task §3):
 *   - All subtotal and total calculations use DecimalService (BCMath).
 *   - No native PHP float (*) for money values.
 */
class SalesService
{
    public function __construct(
        private readonly NumberGeneratorService $numbers,
        private readonly InventoryService       $inventory,
        private readonly PriceResolverService   $prices,
    ) {}

    public function create(array $data, User $user): SalesOrder
    {
        return DB::transaction(function () use ($data, $user) {
            $so = $this->numbers->withRetry(fn() => SalesOrder::create([
                'sales_number' => $this->numbers->nextSalesNumber($data['date']),
                'customer_id'  => $data['customer_id'],
                'date'         => $data['date'],
                'notes'        => $data['notes'] ?? null,
                'status'       => 'DRAFT',
                'total_amount' => '0.00',
                'created_by'   => $user->id,
            ]));

            $total = '0.00';

            foreach ($data['items'] as $item) {
                $pu = ProductUnit::where('product_id', $item['product_id'])
                    ->where('unit_id', $item['unit_id'])
                    ->firstOrFail();

                // ── PRICE AUTHORITY: resolve from master, never from request ──
                $sellingPrice = $this->prices->resolveSalePrice(
                    (int) $item['product_id'],
                    (int) $item['unit_id'],
                    $data['date'],
                );

                // ── BCMath arithmetic ─────────────────────────────────────────
                $qty      = DecimalService::toQty($item['quantity']);
                $subtotal = DecimalService::moneyMul($sellingPrice, $qty);
                $total    = DecimalService::moneyAdd($total, $subtotal);

                SalesOrderItem::create([
                    'sales_order_id'    => $so->id,
                    'product_id'        => $item['product_id'],
                    'unit_id'           => $item['unit_id'],
                    'conversion_factor' => DecimalService::toQty($pu->conversion_factor),
                    'quantity'          => $qty,
                    'selling_price'     => $sellingPrice,   // snapshot from master
                    'subtotal'          => $subtotal,
                ]);
            }

            $so->update(['total_amount' => $total]);

            if ($data['post'] ?? false) {
                $so = $this->postOrder($so, $user);
            }

            return $so->load('items.product', 'items.unit', 'customer', 'createdBy', 'invoice');
        });
    }

    public function post(SalesOrder $so, User $user): SalesOrder
    {
        if ($so->status !== 'DRAFT') {
            throw new \RuntimeException('Hanya DRAFT yang bisa diposting.');
        }
        return DB::transaction(fn() => $this->postOrder($so, $user));
    }

    private function postOrder(SalesOrder $so, User $user): SalesOrder
    {
        $so->load('items');

        foreach ($so->items as $item) {
            $baseQty = DecimalService::qtyMul($item->quantity, $item->conversion_factor);

            $this->inventory->decreaseStock(
                (int)    $item->product_id,
                (float)  $baseQty,
                         $so->sales_number,
                         'sales',
                (float)  $item->quantity,
                (int)    $item->unit_id,
                (float)  $item->conversion_factor,
                         $user->id,
            );
        }

        $so->update(['status' => 'COMPLETED']);

        $this->numbers->withRetry(fn() => Invoice::create([
            'invoice_number' => $this->numbers->nextInvoiceNumber($so->date->toDateString()),
            'sales_order_id' => $so->id,
            'issued_at'      => now(),
            'total_amount'   => $so->total_amount,
        ]));

        return $so->fresh('invoice');
    }

    public function cancel(SalesOrder $so): SalesOrder
    {
        if ($so->status !== 'DRAFT') {
            throw new \RuntimeException('Hanya DRAFT yang bisa dibatalkan.');
        }
        $so->update(['status' => 'CANCELLED']);
        return $so->fresh();
    }
}
