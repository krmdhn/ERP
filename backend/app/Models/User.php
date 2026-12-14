<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable {
    use HasApiTokens, HasFactory, HasRoles, Notifiable;
    protected $fillable = ['name','email','password','status'];
    protected $hidden = ['password','remember_token'];
    protected $casts = ['email_verified_at'=>'datetime','password'=>'hashed'];
    public function purchaseOrders() { return $this->hasMany(PurchaseOrder::class,'created_by'); }
    public function salesOrders() { return $this->hasMany(SalesOrder::class,'created_by'); }
    public function requestedAdjustments() { return $this->hasMany(StockAdjustment::class,'requested_by'); }
    public function reviewedAdjustments() { return $this->hasMany(StockAdjustment::class,'reviewed_by'); }
}
