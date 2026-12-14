<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class CompanySetting extends Model {
    protected $fillable = ['key','value'];
    public static function getSetting(string $key, ?string $default=null): ?string {
        return static::where('key',$key)->value('value') ?? $default;
    }
    public static function setSetting(string $key, ?string $value): void {
        static::updateOrCreate(['key'=>$key],['value'=>$value]);
    }
}
