<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class PurchaseOrderItem extends Model {
    protected $fillable = ['purchase_order_id','product_id','unit_id','conversion_factor','quantity','purchase_price','subtotal'];
    protected $casts = ['conversion_factor'=>'decimal:4','quantity'=>'decimal:4','purchase_price'=>'decimal:2','subtotal'=>'decimal:2'];
    public function purchaseOrder() { return $this->belongsTo(PurchaseOrder::class); }
    public function product() { return $this->belongsTo(Product::class); }
    public function unit() { return $this->belongsTo(Unit::class); }
}
