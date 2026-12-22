<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SalesOrder extends Model {
    use HasFactory, SoftDeletes;
    protected $fillable = ['sales_number','customer_id','customer_name','date','notes','status','total_amount','created_by'];
    protected $casts = ['date'=>'date','total_amount'=>'decimal:2'];
    public function customer() { return $this->belongsTo(Customer::class); }
    public function createdBy() { return $this->belongsTo(User::class,'created_by'); }
    public function items() { return $this->hasMany(SalesOrderItem::class); }
    public function invoice() { return $this->hasOne(Invoice::class); }

    /**
     * Nama yang ditampilkan: customer_name jika diisi, fallback ke customer->name.
     */
    public function getDisplayNameAttribute(): string
    {
        if ($this->customer_name && trim($this->customer_name) !== '') {
            return trim($this->customer_name);
        }
        return $this->customer?->name ?? '—';
    }
}
