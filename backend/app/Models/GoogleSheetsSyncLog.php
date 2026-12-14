<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class GoogleSheetsSyncLog extends Model {
    protected $fillable = ['category','status','message','started_at','finished_at'];
    protected $casts = ['started_at'=>'datetime','finished_at'=>'datetime'];
}
