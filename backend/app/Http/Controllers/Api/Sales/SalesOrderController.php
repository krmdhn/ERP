<?php
namespace App\Http\Controllers\Api\Sales;
use App\Http\Controllers\Controller;
use App\Models\CompanySetting;
use App\Models\SalesOrder;
use App\Services\SalesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalesOrderController extends Controller
{
    public function __construct(private readonly SalesService $service) {}

    public function index(Request $request): JsonResponse
    {
        $isAdmin = ! $request->user()->can('finance.view');
        $q = SalesOrder::with(['customer','createdBy'])->withCount('items')->orderByDesc('date');

        // Admin hanya boleh lihat penjualan pasar
        if ($isAdmin) {
            $q->where('location', 'pasar');
        } else {
            if ($loc = $request->location) $q->where('location', $loc);
        }

        if ($s = $request->search) {
            $sl = strtolower($s);
            $q->whereRaw('LOWER(sales_number) LIKE ?', ["%{$sl}%"]);
        }
        if ($st = $request->status) $q->where('status', $st);
        $pp   = min((int) $request->input('page_size', 10), 50);
        $data = $q->paginate($pp);
        return response()->json([
            'items'    => $data->map(fn($so) => $this->fmtList($so)),
            'total'    => $data->total(),
            'page'     => $data->currentPage(),
            'pageSize' => $data->perPage(),
        ]);
    }

    public function show(Request $request, SalesOrder $salesOrder): JsonResponse
    {
        if (! $request->user()->can('finance.view') && ($salesOrder->location ?? 'gudang') !== 'pasar') {
            abort(403, 'Akses ditolak: admin hanya dapat melihat penjualan pasar.');
        }
        $salesOrder->load(['customer','createdBy','items.product','items.unit']);
        return response()->json(['data' => $this->fmtDetail($salesOrder)]);
    }

    public function store(Request $request): JsonResponse
    {
        $isAdmin = ! $request->user()->can('finance.view');

        $v = $request->validate([
            'customer_id'        => ['nullable', 'exists:customers,id'],
            'customer_name'      => ['nullable', 'string', 'max:150'],
            'date'               => ['required', 'date'],
            'notes'              => ['nullable', 'string'],
            'location'           => ['nullable', 'in:gudang,pasar'],
            'post'               => ['boolean'],
            'items'              => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.unit_id'    => ['required', 'exists:units,id'],
            'items.*.quantity'   => ['required', 'numeric', 'min:0.0001'],
        ]);

        if ($isAdmin) {
            // Admin: location kosong → 'pasar'; 'gudang' → 403
            $loc = $v['location'] ?? null;
            if ($loc === 'gudang') {
                abort(403, 'Admin hanya dapat membuat penjualan dari pasar.');
            }
            $v['location'] = 'pasar';
        }

        $so = $this->service->create($v, $request->user());
        return response()->json(['data' => $this->fmtDetail($so)], 201);
    }

    public function post(Request $request, SalesOrder $salesOrder): JsonResponse
    {
        if (! $request->user()->can('finance.view') && ($salesOrder->location ?? 'gudang') !== 'pasar') {
            abort(403, 'Akses ditolak: admin hanya dapat memposting penjualan pasar.');
        }
        return response()->json(['data' => $this->fmtDetail($this->service->post($salesOrder, $request->user()))]);
    }

    public function cancel(Request $request, SalesOrder $salesOrder): JsonResponse
    {
        if (! $request->user()->can('finance.view') && ($salesOrder->location ?? 'gudang') !== 'pasar') {
            abort(403, 'Akses ditolak: admin hanya dapat membatalkan penjualan pasar.');
        }
        return response()->json(['data' => $this->fmtDetail($this->service->cancel($salesOrder))]);
    }

    public function invoice(Request $request, SalesOrder $salesOrder): JsonResponse
    {
        if (! $request->user()->can('finance.view') && ($salesOrder->location ?? 'gudang') !== 'pasar') {
            abort(403, 'Akses ditolak: admin hanya dapat melihat faktur penjualan pasar.');
        }
        if ($salesOrder->status !== 'COMPLETED') abort(422, 'Faktur hanya tersedia untuk transaksi yang telah diposting.');
        $salesOrder->load(['customer','items.product','items.unit','invoice']);
        $inv = $salesOrder->invoice;

        $hasCustomName = $salesOrder->customer_name && trim($salesOrder->customer_name) !== '';
        $displayName   = $salesOrder->display_name;

        return response()->json(['data' => [
            'invoiceNumber'   => $inv?->invoice_number,
            'salesOrderId'    => $salesOrder->id,
            'salesNumber'     => $salesOrder->sales_number,
            'issuedAt'        => $inv?->issued_at?->toIso8601String(),
            'customerName'    => $displayName,
            'customerAddress' => $hasCustomName ? null : $salesOrder->customer?->address,
            'companyName'     => CompanySetting::getSetting('company_name'),
            'companyAddress'  => CompanySetting::getSetting('company_address'),
            'companyPhone'    => CompanySetting::getSetting('company_phone'),
            'location'        => $salesOrder->location ?? 'gudang',
            'items'           => $salesOrder->items->map(fn($i) => [
                'productName' => $i->product?->name ?? '—',
                'quantity'    => (float) $i->quantity,
                'unit'        => $i->unit?->abbreviation ?? '?',
                'unitPrice'   => (float) $i->selling_price,
                'subtotal'    => (float) $i->subtotal,
            ]),
            'totalAmount' => (float) $salesOrder->total_amount,
        ]]);
    }

    private function fmtList(SalesOrder $so): array
    {
        return [
            'id'           => $so->id,
            'salesNumber'  => $so->sales_number,
            'date'         => $so->date?->toDateString(),
            'customerName' => $so->display_name,
            'location'     => $so->location ?? 'gudang',
            'totalItems'   => $so->items_count ?? 0,
            'totalAmount'  => (float) $so->total_amount,
            'status'       => $so->status,
            'createdBy'    => $so->createdBy?->name ?? '—',
        ];
    }

    private function fmtDetail(SalesOrder $so): array
    {
        return [
            'id'           => $so->id,
            'salesNumber'  => $so->sales_number,
            'customerId'   => $so->customer_id,
            'customerName' => $so->display_name,
            'date'         => $so->date?->toDateString(),
            'notes'        => $so->notes,
            'location'     => $so->location ?? 'gudang',
            'status'       => $so->status,
            'totalAmount'  => (float) $so->total_amount,
            'createdBy'    => $so->createdBy?->name ?? '—',
            'items'        => $so->items->map(fn($i) => [
                'productId'        => $i->product_id,
                'productName'      => $i->product?->name ?? '—',
                'unitId'           => $i->unit_id,
                'unit'             => $i->unit?->abbreviation ?? '?',
                'conversionFactor' => (float) $i->conversion_factor,
                'quantity'         => (float) $i->quantity,
                'sellingPrice'     => (float) $i->selling_price,
                'subtotal'         => (float) $i->subtotal,
            ]),
        ];
    }
}
