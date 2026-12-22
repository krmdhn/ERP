<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\SalesOrder;
use App\Models\StockBalance;
use App\Services\InventoryService;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * Sales flow: draft, post (stock decrease, invoice), overselling prevention.
 */
class SalesFlowTest extends TestCase
{
    use InteractsWithTenantData;

    private function seedStock(int $quantity): array
    {
        $product  = $this->createProductWithMaster();
        $customer = $this->createCustomer();
        $admin    = $this->createUser('super_admin', ['email' => 'seeder@test.local']);

        app(InventoryService::class)->increaseStock(
            $product->id, (float) $quantity, 'PO-SEED-0001', 'purchase',
            (float) $quantity, $product->base_unit_id, 1, $admin->id,
        );

        return [$product, $customer];
    }

    private function salesPayload($product, $customer, int $qty, array $overrides = []): array
    {
        return array_merge([
            'customer_id' => $customer->id,
            'date'        => now()->toDateString(),
            'post'        => false,
            'items'       => [[
                'product_id'   => $product->id,
                'unit_id'      => $product->base_unit_id,
                'quantity'     => $qty,
                'selling_price' => 3500,
            ]],
        ], $overrides);
    }

    public function test_sales_draft_creation(): void
    {
        [$product, $customer] = $this->seedStock(100);
        $this->actingAsApi($this->createUser('admin'));

        $r = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 5));
        $r->assertStatus(201)
            ->assertJsonPath('data.status', 'DRAFT');
        $this->assertEqualsWithDelta(17500.0, (float) $r->json('data.totalAmount'), 0.001);

        $this->assertSame(100.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));
    }

    public function test_sales_post_decreases_stock_and_creates_invoice(): void
    {
        [$product, $customer] = $this->seedStock(100);
        $this->actingAsApi($this->createUser('super_admin', ['email' => 'sa-sales@test.local']));

        $soId = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 5))
            ->json('data.id');

        $r = $this->postJson("/api/sales/{$soId}/post");
        $r->assertStatus(200)->assertJsonPath('data.status', 'COMPLETED');

        $this->assertSame(95.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));

        $invoice = Invoice::where('sales_order_id', $soId)->first();
        $this->assertNotNull($invoice, 'Invoice must be auto-created on sales post.');
        $this->assertEqualsWithDelta(17500.0, (float) $invoice->total_amount, 0.001);
        $this->assertMatchesRegularExpression('/^INV-\d{4}-\d{4}$/', $invoice->invoice_number);
    }

    public function test_overselling_prevented(): void
    {
        [$product, $customer] = $this->seedStock(10);
        $this->actingAsApi($this->createUser('super_admin', ['email' => 'sa-over@test.local']));

        $soId = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 50))
            ->json('data.id');

        // decreaseStock throws RuntimeException → 422 (handler converts)
        $r = $this->postJson("/api/sales/{$soId}/post");
        $r->assertStatus(422);

        $this->assertSame('DRAFT', SalesOrder::find($soId)->status);
        $this->assertSame(10.0, (float) StockBalance::where('product_id', $product->id)->value('quantity_base'));
    }

    public function test_sequential_sales_numbers_and_invoices(): void
    {
        [$product, $customer] = $this->seedStock(100);
        $this->actingAsApi($this->createUser('super_admin', ['email' => 'sa-seq@test.local']));
        $year = now()->year;

        $a = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 1, ['post' => true]))
            ->json('data.salesNumber');
        $b = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 1, ['post' => true]))
            ->json('data.salesNumber');

        $this->assertSame("SO-{$year}-0001", $a);
        $this->assertSame("SO-{$year}-0002", $b);

        $invA = Invoice::first();
        $this->assertSame("INV-{$year}-0001", $invA->invoice_number);
        $this->assertSame(2, Invoice::count());
    }

    public function test_sales_cancel_draft_only(): void
    {
        [$product, $customer] = $this->seedStock(100);
        $this->actingAsApi($this->createUser('super_admin', ['email' => 'sa-cancel@test.local']));

        $soId = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 5))
            ->json('data.id');

        $r = $this->postJson("/api/sales/{$soId}/cancel");
        $r->assertStatus(200)->assertJsonPath('data.status', 'CANCELLED');

        // COMPLETED cannot be cancelled (422)
        $so2Id = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 5, ['post' => true]))
            ->json('data.id');
        $r = $this->postJson("/api/sales/{$so2Id}/cancel");
        $r->assertStatus(422);
    }

    public function test_invoice_endpoint_requires_completed_status(): void
    {
        [$product, $customer] = $this->seedStock(100);
        $this->actingAsApi($this->createUser('super_admin', ['email' => 'sa-inv@test.local']));

        $soId = $this->postJson('/api/sales', $this->salesPayload($product, $customer, 5))
            ->json('data.id');

        $r = $this->getJson("/api/sales/{$soId}/invoice");
        $r->assertStatus(422);

        $this->postJson("/api/sales/{$soId}/post");
        $r = $this->getJson("/api/sales/{$soId}/invoice");
        $r->assertStatus(200)
            ->assertJsonPath('data.customerName', 'Toko Test Jaya');
        $this->assertEqualsWithDelta(17500.0, (float) $r->json('data.totalAmount'), 0.001);
        $this->assertSame(1, count($r->json('data.items')));
        $this->assertNotNull($r->json('data.invoiceNumber'));
    }

    public function test_sales_validates_required_fields(): void
    {
        $this->actingAsApi($this->createUser('admin'));
        $this->postJson('/api/sales', [])->assertStatus(422)
            ->assertJsonValidationErrors(['date', 'items']);
    }
}
