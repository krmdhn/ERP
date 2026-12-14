<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
class PurchaseOrder extends Model {
    use HasFactory, SoftDeletes;
    protected $fillable = ['purchase_number','supplier_id','date','supplier_invoice_number','notes','status','total_amount','created_by'];
    protected $casts = ['date'=>'date','total_amount'=>'decimal:2'];
    public function supplier() { return $this->belongsTo(Supplier::class); }
    public function createdBy() { return $this->belongsTo(User::class,'created_by'); }
    public function items() { return $this->hasMany(PurchaseOrderItem::class); }
}
