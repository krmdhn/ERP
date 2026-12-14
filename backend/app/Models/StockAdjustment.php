<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class StockAdjustment extends Model {
    use HasFactory;
    protected $fillable = ['product_id','current_system_stock','physical_count','difference','reason','description','status','requested_by','reviewed_by','reviewed_at'];
    protected $casts = ['current_system_stock'=>'decimal:4','physical_count'=>'decimal:4','difference'=>'decimal:4','reviewed_at'=>'datetime'];
    public function product() { return $this->belongsTo(Product::class); }
    public function requestedBy() { return $this->belongsTo(User::class,'requested_by'); }
    public function reviewedBy() { return $this->belongsTo(User::class,'reviewed_by'); }
}
