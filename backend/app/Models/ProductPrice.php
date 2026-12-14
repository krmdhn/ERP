<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ProductPrice extends Model {
    protected $fillable = ['product_id','unit_id','price_type','amount','effective_date'];
    protected $casts = ['amount'=>'decimal:2','effective_date'=>'date'];
    public function product() { return $this->belongsTo(Product::class); }
    public function unit() { return $this->belongsTo(Unit::class); }
}
