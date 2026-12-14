<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Invoice extends Model {
    protected $fillable = ['invoice_number','sales_order_id','issued_at','total_amount'];
    protected $casts = ['issued_at'=>'datetime','total_amount'=>'decimal:2'];
    public function salesOrder() { return $this->belongsTo(SalesOrder::class); }
}
