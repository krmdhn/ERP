<?php
namespace App\Providers;
use App\Services\InventoryService;
use App\Services\NumberGeneratorService;
use App\Services\PriceResolverService;
use App\Services\PurchaseService;
use App\Services\SalesService;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(NumberGeneratorService::class);
        $this->app->singleton(InventoryService::class);
        $this->app->singleton(PriceResolverService::class);
        $this->app->singleton(PurchaseService::class);
        $this->app->singleton(SalesService::class);
    }

    public function boot(): void {}
}
