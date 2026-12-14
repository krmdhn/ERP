<?php
namespace App\Services;
use App\Models\ProductUnit;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\User;
use App\Services\DecimalService;
use Illuminate\Support\Facades\DB;

class PurchaseService
{
    public function __construct(
        private readonly NumberGeneratorService $numbers,
        private readonly InventoryService $inventory,
    ) {}

    public function create(array $data, User $user): PurchaseOrder
    {
        return DB::transaction(function () use ($data, $user) {
            $po = $this->numbers->withRetry(fn() => PurchaseOrder::create([
                'purchase_number'         => $this->numbers->nextPurchaseNumber($data['date']),
                'supplier_id'             => $data['supplier_id'],
                'date'                    => $data['date'],
                'supplier_invoice_number' => $data['supplier_invoice_number'] ?? null,
                'notes'                   => $data['notes'] ?? null,
                'status'                  => ($data['post'] ?? false) ? 'WAITING_RECEIPT' : 'DRAFT',
                'total_amount'            => 0,
                'created_by'              => $user->id,
            ]));
            $total = '0.00';

            foreach ($data['items'] as $item) {
                $pu = ProductUnit::where('product_id', $item['product_id'])
                    ->where('unit_id', $item['unit_id'])->firstOrFail();

                $qty      = DecimalService::toQty($item['quantity']);
                $price    = DecimalService::toMoney($item['purchase_price']);
                $subtotal = DecimalService::moneyMul($price, $qty);
                $total    = DecimalService::moneyAdd($total, $subtotal);

                PurchaseOrderItem::create([
                    'purchase_order_id' => $po->id,
                    'product_id'        => $item['product_id'],
                    'unit_id'           => $item['unit_id'],
                    'conversion_factor' => DecimalService::toQty($pu->conversion_factor),
                    'quantity'          => $qty,
                    'purchase_price'    => $price,
                    'subtotal'          => $subtotal,
                ]);
            }
            $po->update(['total_amount' => $total]);
            return $po->load('items.product', 'items.unit', 'supplier', 'createdBy');
        });
    }

    public function post(PurchaseOrder $po): PurchaseOrder
    {
        if ($po->status !== 'DRAFT') throw new \RuntimeException('Hanya DRAFT yang bisa diposting.');
        $po->update(['status' => 'WAITING_RECEIPT']);
        return $po->fresh();
    }

    /** Receives goods: increases stock + records IN movements. Status → COMPLETED (decision 4A). */
    public function receive(PurchaseOrder $po, User $user): PurchaseOrder
    {
        if ($po->status !== 'WAITING_RECEIPT') {
            throw new \RuntimeException('Barang hanya bisa diterima untuk transaksi WAITING_RECEIPT.');
        }
        return DB::transaction(function () use ($po, $user) {
            $po->load('items');
            foreach ($po->items as $item) {
                $baseQty = (float) $item->quantity * (float) $item->conversion_factor;
                $this->inventory->increaseStock(
                    $item->product_id, $baseQty, $po->purchase_number, 'purchase',
                    (float) $item->quantity, $item->unit_id,
                    (float) $item->conversion_factor, $user->id,
                );
            }
            $po->update(['status' => 'COMPLETED']);
            return $po->fresh('items.product', 'items.unit', 'supplier', 'createdBy');
        });
    }

    public function cancel(PurchaseOrder $po): PurchaseOrder
    {
        if (in_array($po->status, ['COMPLETED', 'CANCELLED'])) {
            throw new \RuntimeException('Transaksi ini tidak bisa dibatalkan.');
        }
        $po->update(['status' => 'CANCELLED']);
        return $po->fresh();
    }
}
