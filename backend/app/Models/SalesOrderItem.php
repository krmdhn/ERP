<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class SalesOrderItem extends Model {
    protected $fillable = [
        'sales_order_id', 'product_id', 'unit_id',
        'conversion_factor', 'quantity', 'selling_price', 'subtotal', 'unit_cost',
    ];
    protected $casts = [
        'conversion_factor' => 'decimal:4',
        'quantity'          => 'decimal:4',
        'selling_price'     => 'decimal:2',
        'subtotal'          => 'decimal:2',
        'unit_cost'         => 'decimal:4',
    ];
    public function salesOrder() { return $this->belongsTo(SalesOrder::class); }
    public function product()    { return $this->belongsTo(Product::class); }
    public function unit()       { return $this->belongsTo(Unit::class); }
}
