<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class StockMovement extends Model {
    public $timestamps = false;
    protected $fillable = [
        'reference_number', 'reference_type', 'product_id',
        'movement_type', 'quantity', 'unit_id', 'conversion_factor',
        'quantity_base', 'unit_cost', 'supplier_id', 'description',
        'location', 'created_by',
    ];
    protected $casts = [
        'quantity'          => 'decimal:4',
        'conversion_factor' => 'decimal:4',
        'quantity_base'     => 'decimal:4',
        'unit_cost'         => 'decimal:4',
        'created_at'        => 'datetime',
    ];
    public function product()    { return $this->belongsTo(Product::class); }
    public function unit()       { return $this->belongsTo(Unit::class); }
    public function supplier()   { return $this->belongsTo(Supplier::class); }
    public function createdBy()  { return $this->belongsTo(User::class, 'created_by'); }
}
