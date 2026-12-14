<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class StockBalance extends Model {
    public $timestamps = false;
    protected $fillable = ['product_id','quantity_base'];
    protected $casts = ['quantity_base'=>'decimal:4','updated_at'=>'datetime'];
    public function product() { return $this->belongsTo(Product::class); }
}
