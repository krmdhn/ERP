<?php
namespace App\Http\Controllers\Api\Master;
use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\ProductUnit;
use App\Models\StockBalance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $isAdmin    = ! $request->user()->can('finance.view');
        $pasarMode  = $isAdmin || $request->input('location') === 'pasar';

        $q = Product::with(['category','baseUnit','stockBalance']);
        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->where(fn($q) => $q->whereRaw('LOWER(name) LIKE ?', ["%{$sl}%"])
                                   ->orWhereRaw('LOWER(sku) LIKE ?', ["%{$sl}%"]));
        }
        if ($c = $request->category_id) $q->where('category_id',$c);
        if ($st = $request->status) $q->where('status',$st);
        $pp = min((int)$request->input('page_size',10),50);
        $data = $q->orderBy('name')->paginate($pp);
        $items = $data->map(function(Product $p) use ($pasarMode) {
            $defaultPrice = $p->productPrices()->where('unit_id',$p->base_unit_id)->where('price_type','sale')->orderByDesc('effective_date')->value('amount');
            $stock = $pasarMode
                ? (float)($p->stockBalance?->market_quantity_base ?? 0)
                : (float)($p->stockBalance?->quantity_base ?? 0);
            return ['id'=>$p->id,'sku'=>$p->sku,'name'=>$p->name,'categoryId'=>$p->category_id,'categoryName'=>$p->category?->name??'—','baseUnit'=>$p->baseUnit?->abbreviation??'?','availableStock'=>$stock,'defaultSellingPrice'=>$defaultPrice?(float)$defaultPrice:null,'minimumStock'=>$p->minimum_stock,'status'=>$p->status];
        });
        return response()->json(['items'=>$items,'total'=>$data->total(),'page'=>$data->currentPage(),'pageSize'=>$data->perPage()]);
    }

    public function show(Request $request, Product $product): JsonResponse
    {
        $product->load(['category','baseUnit','productUnits.unit','productPrices.unit','stockBalance']);
        $canFinance = $request->user()->can('finance.view');
        $isAdmin    = ! $canFinance;

        $productData = [
            'id'           => $product->id,
            'sku'          => $product->sku,
            'name'         => $product->name,
            'categoryId'   => $product->category_id,
            'baseUnitId'   => $product->base_unit_id,
            'minimumStock' => $product->minimum_stock,
            'description'  => $product->description,
            'status'       => $product->status,
        ];

        if ($canFinance) {
            $productData['costPrice'] = $product->cost_price ? (float) $product->cost_price : null;
        }

        // Admin: hanya harga jual, stok = stok pasar
        $prices = $isAdmin
            ? $product->productPrices->where('price_type', 'sale')->values()
            : $product->productPrices;

        $stock = $isAdmin
            ? (float)($product->stockBalance?->market_quantity_base ?? 0)
            : (float)($product->stockBalance?->quantity_base ?? 0);

        return response()->json(['data' => [
            'product' => $productData,
            'units'   => $product->productUnits->map(fn($u) => ['id'=>$u->id,'productId'=>$u->product_id,'unitId'=>$u->unit_id,'conversionFactor'=>(float)$u->conversion_factor]),
            'prices'  => $prices->map(fn($p) => ['id'=>$p->id,'productId'=>$p->product_id,'unitId'=>$p->unit_id,'priceType'=>$p->price_type,'amount'=>(float)$p->amount,'effectiveDate'=>$p->effective_date?->toDateString()]),
            'stock'   => $stock,
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $this->validateInput($request);
        $product = DB::transaction(function() use ($v){
            $p = Product::create(['sku'=>$v['sku'],'name'=>$v['name'],'category_id'=>$v['category_id'],'base_unit_id'=>$v['base_unit_id'],'minimum_stock'=>$v['minimum_stock'],'description'=>$v['description']??null,'status'=>$v['status']]);
            StockBalance::create(['product_id'=>$p->id,'quantity_base'=>0]);
            $this->syncUnitsAndPrices($p,$v);
            if (array_key_exists('cost_price', $v) && $v['cost_price'] !== null) {
                $p->update(['cost_price' => $v['cost_price']]);
            }
            return $p;
        });
        return response()->json(['data'=>$product],201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $v = $this->validateInput($request,$product->id);
        DB::transaction(function() use ($product,$v){
            $product->update(['sku'=>$v['sku'],'name'=>$v['name'],'category_id'=>$v['category_id'],'base_unit_id'=>$v['base_unit_id'],'minimum_stock'=>$v['minimum_stock'],'description'=>$v['description']??null,'status'=>$v['status']]);
            $this->syncUnitsAndPrices($product,$v);
            if (array_key_exists('cost_price', $v) && $v['cost_price'] !== null) {
                $product->update(['cost_price' => $v['cost_price']]);
            }
        });
        return response()->json(['data'=>$product->fresh()]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $hasTransactions = \App\Models\StockMovement::where('product_id', $product->id)->exists()
            || \App\Models\SalesOrderItem::where('product_id', $product->id)->exists()
            || \App\Models\PurchaseOrderItem::where('product_id', $product->id)->exists()
            || \App\Models\StockAdjustment::where('product_id', $product->id)->exists();

        if ($hasTransactions) {
            abort(422, 'Produk sudah punya transaksi, nonaktifkan saja.');
        }

        DB::transaction(function () use ($product) {
            $product->productPrices()->delete();
            $product->productUnits()->delete();
            StockBalance::where('product_id', $product->id)->delete();
            $product->delete();
        });

        return response()->json(['message' => 'Produk berhasil dihapus.']);
    }

    public function setStatus(Request $request, Product $product): JsonResponse
    {
        $request->validate(['status'=>['required','in:active,inactive']]);
        $product->update(['status'=>$request->status]);
        return response()->json(['data'=>$product]);
    }

    private function validateInput(Request $request, ?int $excludeId=null): array
    {
        return $request->validate([
            'sku'=>['required','string','max:50',"unique:products,sku,{$excludeId}"],
            'name'=>['required','string','max:200'],
            'category_id'=>['required','exists:categories,id'],
            'base_unit_id'=>['required','exists:units,id'],
            'minimum_stock'=>['required','integer','min:0'],
            'description'=>['nullable','string'],
            'status'=>['required','in:active,inactive'],
            'cost_price'=>['nullable','numeric','min:0'],
            'units'=>['required','array','min:1'],
            'units.*.unit_id'=>['required','exists:units,id'],
            'units.*.conversion_factor'=>['required','numeric','min:0.0001'],
            'prices'=>['nullable','array'],
            'prices.*.unit_id'=>['required','exists:units,id'],
            'prices.*.price_type'=>['required','in:purchase,sale'],
            'prices.*.amount'=>['required','numeric','min:0'],
        ]);
    }

    private function syncUnitsAndPrices(Product $product, array $v): void
    {
        $baseUnit = collect($v['units'])->firstWhere('unit_id',$v['base_unit_id']);
        if (!$baseUnit || (float)$baseUnit['conversion_factor'] !== 1.0) {
            throw new \InvalidArgumentException('Faktor konversi satuan dasar harus tepat 1.');
        }
        $product->productUnits()->delete();
        foreach ($v['units'] as $u) {
            ProductUnit::create(['product_id'=>$product->id,'unit_id'=>$u['unit_id'],'conversion_factor'=>$u['conversion_factor']]);
        }
        $product->productPrices()->delete();
        foreach ($v['prices']??[] as $p) {
            ProductPrice::create(['product_id'=>$product->id,'unit_id'=>$p['unit_id'],'price_type'=>$p['price_type'],'amount'=>$p['amount'],'effective_date'=>'2000-01-01']);
        }
    }
}
