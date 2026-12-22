<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Expense extends Model
{
    protected $fillable = ['expense_category_id', 'date', 'amount', 'note', 'created_by'];
    protected $casts    = ['date' => 'date', 'amount' => 'decimal:2'];

    public function category()  { return $this->belongsTo(ExpenseCategory::class, 'expense_category_id'); }
    public function createdBy() { return $this->belongsTo(User::class, 'created_by'); }
}
