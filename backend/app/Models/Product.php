<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
class Product extends Model {
    use HasFactory, SoftDeletes;
    protected $fillable = ['sku','name','category_id','base_unit_id','minimum_stock','cost_price','description','status'];
    protected $casts = ['cost_price' => 'decimal:4'];
    public function category() { return $this->belongsTo(Category::class); }
    public function baseUnit() { return $this->belongsTo(Unit::class,'base_unit_id'); }
    public function productUnits() { return $this->hasMany(ProductUnit::class); }
    public function productPrices() { return $this->hasMany(ProductPrice::class); }
    public function stockBalance() { return $this->hasOne(StockBalance::class); }
    public function stockMovements() { return $this->hasMany(StockMovement::class); }
}
