<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class StockBalance extends Model {
    public $timestamps = false;
    protected $fillable = [
        'product_id',
        'quantity_base',
        'avg_cost',
        'market_quantity_base',
        'market_avg_cost',
    ];
    protected $casts = [
        'quantity_base'        => 'decimal:4',
        'avg_cost'             => 'decimal:4',
        'market_quantity_base' => 'decimal:4',
        'market_avg_cost'      => 'decimal:4',
        'updated_at'           => 'datetime',
    ];
    public function product() { return $this->belongsTo(Product::class); }
}
