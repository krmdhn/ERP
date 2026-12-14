<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ProductUnit extends Model {
    protected $fillable = ['product_id','unit_id','conversion_factor'];
    protected $casts = ['conversion_factor'=>'decimal:4'];
    public function product() { return $this->belongsTo(Product::class); }
    public function unit() { return $this->belongsTo(Unit::class); }
}
