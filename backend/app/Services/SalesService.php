<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\ProductUnit;
use App\Models\SalesOrder;
use App\Models\SalesOrderItem;
use App\Models\StockBalance;
use App\Models\User;
use Illuminate\Support\Facades\DB;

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
            $customerId = $data['customer_id'] ?? null;
            if (! $customerId) {
                $customerId = Customer::firstOrCreate(
                    ['name' => 'Pelanggan Umum'],
                    ['status' => 'active'],
                )->id;
            }

            $location = $data['location'] ?? 'gudang';

            $so = $this->numbers->withRetry(fn() => SalesOrder::create([
                'sales_number'  => $this->numbers->nextSalesNumber($data['date']),
                'customer_id'   => $customerId,
                'customer_name' => isset($data['customer_name']) && trim($data['customer_name']) !== ''
                                    ? trim($data['customer_name'])
                                    : null,
                'date'          => $data['date'],
                'notes'         => $data['notes'] ?? null,
                'location'      => $location,
                'status'        => 'DRAFT',
                'total_amount'  => '0.00',
                'created_by'    => $user->id,
            ]));

            $total = '0.00';

            foreach ($data['items'] as $item) {
                $pu = ProductUnit::where('product_id', $item['product_id'])
                    ->where('unit_id', $item['unit_id'])
                    ->firstOrFail();

                $sellingPrice = $this->prices->resolveSalePrice(
                    (int) $item['product_id'],
                    (int) $item['unit_id'],
                    $data['date'],
                );

                $qty      = DecimalService::toQty($item['quantity']);
                $subtotal = DecimalService::moneyMul($sellingPrice, $qty);
                $total    = DecimalService::moneyAdd($total, $subtotal);

                SalesOrderItem::create([
                    'sales_order_id'    => $so->id,
                    'product_id'        => $item['product_id'],
                    'unit_id'           => $item['unit_id'],
                    'conversion_factor' => DecimalService::toQty($pu->conversion_factor),
                    'quantity'          => $qty,
                    'selling_price'     => $sellingPrice,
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
        $location = $so->location ?? 'gudang';

        foreach ($so->items as $item) {
            $baseQty = DecimalService::qtyMul($item->quantity, $item->conversion_factor);

            $avgCostSnapshot = $this->inventory->decreaseStock(
                productId:        (int)   $item->product_id,
                quantityBase:     (float) $baseQty,
                referenceNumber:          $so->sales_number,
                referenceType:            'sales',
                quantity:         (float) $item->quantity,
                unitId:           (int)   $item->unit_id,
                conversionFactor: (float) $item->conversion_factor,
                createdBy:                $user->id,
                location:                 $location,
            );

            // unit_cost = avg dari lokasi; fallback ke products.cost_price hanya jika avg = 0
            $unitCostToSave = $avgCostSnapshot;
            if (bccomp($avgCostSnapshot, '0', 4) === 0) {
                $product = \App\Models\Product::find($item->product_id);
                if ($product && $product->cost_price) {
                    $unitCostToSave = (string) $product->cost_price;
                }
            }

            $item->update(['unit_cost' => $unitCostToSave]);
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
