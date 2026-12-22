<?php

namespace App\Http\Controllers\Api\Report;

use App\Exports\GenericExport;
use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\SalesOrder;
use App\Models\SalesOrderItem;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Facades\Excel;

class ReportController extends Controller
{
    public function stock(Request $request): JsonResponse
    {
        $canFinance = $request->user()->can('finance.view');
        $items      = $this->stockRows($request, $canFinance);

        $response = ['data' => $items->values()];
        if ($canFinance) {
            $response['totalInventoryValue'] = (float) $items->sum('inventoryValue');
        }
        return response()->json($response);
    }

    public function movements(Request $request): JsonResponse
    {
        $items = $this->movementRows($request);
        return response()->json(['data' => $items->values()]);
    }

    public function sales(Request $request): JsonResponse
    {
        $canFinance = $request->user()->can('finance.view');
        $rows       = $this->salesRows($request, $canFinance);

        $response = ['data' => $rows->values()];
        if ($canFinance) {
            $response['totalProfit'] = (float) $rows
                ->filter(fn ($r) => isset($r['profit']))
                ->sum('profit');
        }
        return response()->json($response);
    }

    // ── Laporan Laba Rugi (finance.view only) ─────────────────────────────────

    public function profit(Request $request): JsonResponse
    {
        if (! $request->user()->can('finance.view')) {
            abort(403, 'Akses laporan laba rugi membutuhkan izin finance.view.');
        }
        $rows = $this->profitRows($request);
        return response()->json(['data' => $rows]);
    }

    public function export(Request $request, string $report): Response|\Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $format = strtolower($request->input('format', 'xlsx'));
        if (! in_array($format, ['xlsx', 'csv'], true)) {
            abort(422, 'Format harus xlsx atau csv.');
        }
        if (! in_array($report, ['stock', 'movements', 'sales', 'profit'], true)) {
            abort(404, 'Laporan tidak ditemukan.');
        }

        $canFinance = $request->user()->can('finance.view');

        // profit wajib finance.view
        if ($report === 'profit' && ! $canFinance) {
            abort(403, 'Akses laporan laba rugi membutuhkan izin finance.view.');
        }

        [$rows, $headings, $moneyLetters] = match ($report) {
            'stock'     => $this->stockExportData($request, $canFinance),
            'movements' => $this->movementsExportData($request),
            'sales'     => $this->salesExportData($request, $canFinance),
            'profit'    => $this->profitExportData($request),
        };

        $export     = new GenericExport($rows, $headings, [], $moneyLetters);
        $filename   = "laporan-{$report}-" . now()->format('Ymd-His') . ".{$format}";
        $writerType = $format === 'csv' ? \Maatwebsite\Excel\Excel::CSV : \Maatwebsite\Excel\Excel::XLSX;

        return Excel::download($export, $filename, $writerType);
    }

    // ── Helpers: data builders ────────────────────────────────────────────────

    private function stockRows(Request $request, bool $canFinance): Collection
    {
        return Product::with(['category', 'baseUnit', 'stockBalance'])
            ->when($request->category_id, fn ($q) => $q->where('category_id', $request->category_id))
            ->when($request->product_id,  fn ($q) => $q->where('id', $request->product_id))
            ->orderBy('name')
            ->get()
            ->map(function (Product $p) use ($canFinance) {
                $available = (float) ($p->stockBalance?->quantity_base ?? 0);
                $row = [
                    'productId'      => $p->id,
                    'sku'            => $p->sku,
                    'name'           => $p->name,
                    'categoryId'     => $p->category_id,
                    'categoryName'   => $p->category?->name ?? '—',
                    'availableStock' => $available,
                    'baseUnit'       => $p->baseUnit?->abbreviation ?? '?',
                    'minimumStock'   => $p->minimum_stock,
                    'status'         => $available <= $p->minimum_stock ? 'low' : 'normal',
                ];
                if ($canFinance) {
                    $avgCost        = (float) ($p->stockBalance?->avg_cost ?? 0);
                    $inventoryValue = (float) bcmul(
                        (string) $available,
                        (string) $avgCost,
                        2
                    );
                    $row['avgCost']        = $avgCost;
                    $row['inventoryValue'] = $inventoryValue;
                }
                return $row;
            });
    }

    private function movementRows(Request $request): Collection
    {
        return StockMovement::with(['product', 'unit', 'createdBy'])
            ->when($request->product_id,    fn ($q) => $q->where('product_id', $request->product_id))
            ->when($request->movement_type, fn ($q) => $q->where('movement_type', $request->movement_type))
            ->when($request->date_from,     fn ($q) => $q->whereDate('created_at', '>=', $request->date_from))
            ->when($request->date_to,       fn ($q) => $q->whereDate('created_at', '<=', $request->date_to))
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (StockMovement $m) => [
                'createdAt'       => $m->created_at?->toIso8601String(),
                'date'            => $m->created_at?->toDateString(),
                'referenceNumber' => $m->reference_number,
                'productName'     => $m->product?->name ?? '—',
                'movementType'    => $m->movement_type,
                'movementLabel'   => $this->movementLabel($m),
                'quantity'        => (float) $m->quantity,
                'unit'            => $m->unit?->abbreviation ?? '?',
                'quantityBase'    => (float) $m->quantity_base,
                'description'     => $m->description ?? $m->reference_number,
                'createdBy'       => $m->createdBy?->name ?? '—',
            ]);
    }

    private function salesRows(Request $request, bool $canFinance): Collection
    {
        return SalesOrder::with(['customer', 'items.product', 'items.unit'])
            ->where('status', 'COMPLETED')
            ->when($request->date_from,    fn ($q) => $q->whereDate('date', '>=', $request->date_from))
            ->when($request->date_to,      fn ($q) => $q->whereDate('date', '<=', $request->date_to))
            ->when($request->customer_id,  fn ($q) => $q->where('customer_id', $request->customer_id))
            ->when($request->customer_name, fn ($q) => $q->where(function ($q2) use ($request) {
                $like = '%' . strtolower($request->customer_name) . '%';
                $q2->whereRaw('LOWER(customer_name) LIKE ?', [$like])
                   ->orWhereHas('customer', fn ($q3) => $q3->whereRaw('LOWER(name) LIKE ?', [$like]));
            }))
            ->orderByDesc('date')
            ->get()
            ->flatMap(function (SalesOrder $so) use ($request, $canFinance) {
                return $so->items
                    ->when($request->product_id,  fn ($c) => $c->where('product_id', $request->product_id))
                    ->when($request->category_id, fn ($c) => $c->filter(
                        fn ($i) => $i->product?->category_id == $request->category_id
                    ))
                    ->map(function ($i) use ($so, $canFinance) {
                        $row = [
                            'date'         => $so->date?->toDateString(),
                            'salesNumber'  => $so->sales_number,
                            'customerName' => $so->display_name,
                            'productName'  => $i->product?->name ?? '—',
                            'quantity'     => (float) $i->quantity,
                            'unit'         => $i->unit?->abbreviation ?? '?',
                            'sellingPrice' => (float) $i->selling_price,
                            'subtotal'     => (float) $i->subtotal,
                        ];
                        if ($canFinance) {
                            $unitCost = (float) ($i->unit_cost ?? 0);
                            if ($unitCost > 0) {
                                // cogs = unit_cost * quantity * conversion_factor
                                $cogs = (float) bcmul(
                                    bcmul((string) $unitCost, (string) $i->quantity, 4),
                                    (string) $i->conversion_factor,
                                    2
                                );
                                $profit = (float) bcsub(
                                    (string) $i->subtotal,
                                    (string) $cogs,
                                    2
                                );
                                $row['unitCost'] = $unitCost;
                                $row['cogs']     = $cogs;
                                $row['profit']   = $profit;
                            }
                            // unitCost=0/null: tidak ada field keuangan di row
                        }
                        return $row;
                    });
            });
    }

    // ── Export data wrappers ──────────────────────────────────────────────────

    private function stockExportData(Request $request, bool $canFinance): array
    {
        $rows = $this->stockRows($request, $canFinance)->map(function ($r) use ($canFinance) {
            $row = [
                $r['sku'],
                $r['name'],
                $r['categoryName'],
                $r['availableStock'],
                $r['baseUnit'],
                $r['minimumStock'],
                $r['status'] === 'low' ? 'Stok Rendah' : 'Normal',
            ];
            if ($canFinance) {
                $row[] = $r['avgCost'];
                $row[] = $r['inventoryValue'];
            }
            return $row;
        });

        $headings = ['SKU', 'Nama Produk', 'Kategori', 'Stok Tersedia', 'Satuan', 'Min. Stok', 'Status'];
        $money    = ['D', 'F'];
        if ($canFinance) {
            $headings[] = 'Modal/pcs';
            $headings[] = 'Nilai Persediaan';
            $money[]    = 'H';
            $money[]    = 'I';

            // Baris total nilai persediaan
            $totalValue = $this->stockRows($request, true)->sum('inventoryValue');
            $totalRow   = array_fill(0, count($headings), '');
            $totalRow[0]                    = 'TOTAL';
            $totalRow[count($headings) - 1] = $totalValue;
            $rows->push($totalRow);
        }
        return [$rows, $headings, $money];
    }

    private function movementsExportData(Request $request): array
    {
        $rows = $this->movementRows($request)->map(fn ($r) => [
            $r['date'],
            $r['referenceNumber'],
            $r['productName'],
            $r['movementLabel'],
            $r['quantity'],
            $r['unit'],
            $r['quantityBase'],
            $r['description'],
            $r['createdBy'],
        ]);
        $headings = ['Tanggal', 'No. Referensi', 'Produk', 'Jenis', 'Jumlah', 'Satuan', 'Jumlah Dasar', 'Keterangan', 'Oleh'];
        return [$rows, $headings, ['E', 'G']];
    }

    /** Label ramah manusia untuk jenis movement. */
    private function movementLabel(StockMovement $m): string
    {
        if (str_starts_with($m->reference_number ?? '', 'PSR-')) {
            return $m->movement_type === 'RETURN' ? 'Kembali dari Pasar' : 'Keluar ke Pasar';
        }
        return match ($m->movement_type) {
            'IN'         => 'Masuk',
            'OUT'        => 'Keluar',
            'RETURN'     => 'Retur',
            'ADJUSTMENT' => 'Penyesuaian',
            default      => $m->movement_type,
        };
    }

    private function salesExportData(Request $request, bool $canFinance): array
    {
        $rows = $this->salesRows($request, $canFinance)->map(function ($r) use ($canFinance) {
            $row = [
                $r['date'],
                $r['salesNumber'],
                $r['customerName'],
                $r['productName'],
                $r['quantity'],
                $r['unit'],
                $r['sellingPrice'],
                $r['subtotal'],
            ];
            if ($canFinance) {
                $row[] = isset($r['cogs'])   ? $r['cogs']   : null;
                $row[] = isset($r['profit']) ? $r['profit'] : null;
            }
            return $row;
        });

        $headings = ['Tanggal', 'No. Penjualan', 'Pelanggan', 'Produk', 'Jumlah', 'Satuan', 'Harga Jual', 'Subtotal'];
        $money    = ['G', 'H'];
        if ($canFinance) {
            $headings[] = 'Modal';
            $headings[] = 'Laba';
            $money[]    = 'I';
            $money[]    = 'J';

            // Baris total: hanya baris yang punya profit
            $allRows       = $this->salesRows($request, true);
            $totalSubtotal = $allRows->sum('subtotal');
            $totalCogs     = $allRows->filter(fn ($r) => isset($r['cogs']))->sum('cogs');
            $totalProfit   = $allRows->filter(fn ($r) => isset($r['profit']))->sum('profit');

            $totalRow    = array_fill(0, count($headings), '');
            $totalRow[0] = 'TOTAL';
            $totalRow[7] = $totalSubtotal;
            $totalRow[8] = $totalCogs ?: null;
            $totalRow[9] = $totalProfit ?: null;
            $rows->push($totalRow);
        }
        return [$rows, $headings, $money];
    }

    // ── Profit rows: dikelompokkan per bulan ─────────────────────────────────

    private function profitRows(Request $request): array
    {
        $dateFrom = $request->date_from;
        $dateTo   = $request->date_to;

        $items = SalesOrderItem::with('salesOrder')
            ->whereHas('salesOrder', function ($q) use ($dateFrom, $dateTo) {
                $q->where('status', 'COMPLETED');
                if ($dateFrom) $q->whereDate('date', '>=', $dateFrom);
                if ($dateTo)   $q->whereDate('date', '<=', $dateTo);
            })
            ->get();

        // Kelompokkan per bulan (YYYY-MM)
        $byMonth = [];
        foreach ($items as $item) {
            $month = $item->salesOrder->date->format('Y-m');
            if (! isset($byMonth[$month])) {
                $byMonth[$month] = [
                    'month'           => $month,
                    'revenue'         => '0.00',
                    'cogs'            => '0.00',
                    'profit'          => '0.00',
                    'noModalCount'    => 0,
                    'noModalRevenue'  => '0.00',
                ];
            }

            $subtotal = (string) $item->subtotal;
            $unitCost = (float) ($item->unit_cost ?? 0);

            if ($unitCost > 0) {
                $cogs = bcmul(
                    bcmul((string) $unitCost, (string) $item->quantity, 4),
                    (string) $item->conversion_factor,
                    2
                );
                $byMonth[$month]['revenue'] = bcadd($byMonth[$month]['revenue'], $subtotal, 2);
                $byMonth[$month]['cogs']    = bcadd($byMonth[$month]['cogs'],    $cogs,     2);
                $byMonth[$month]['profit']  = bcsub($byMonth[$month]['revenue'], $byMonth[$month]['cogs'], 2);
            } else {
                $byMonth[$month]['noModalCount']++;
                $byMonth[$month]['noModalRevenue'] = bcadd($byMonth[$month]['noModalRevenue'], $subtotal, 2);
            }
        }

        ksort($byMonth);

        $rows = array_values(array_map(fn ($r) => [
            'month'          => $r['month'],
            'revenue'        => (float) $r['revenue'],
            'cogs'           => (float) $r['cogs'],
            'profit'         => (float) $r['profit'],
            'noModalCount'   => $r['noModalCount'],
            'noModalRevenue' => (float) $r['noModalRevenue'],
        ], $byMonth));

        // Baris total
        $totalRevenue = array_sum(array_column($rows, 'revenue'));
        $totalCogs    = array_sum(array_column($rows, 'cogs'));
        $totalProfit  = $totalRevenue - $totalCogs;

        return [
            'rows'          => $rows,
            'totalRevenue'  => $totalRevenue,
            'totalCogs'     => $totalCogs,
            'totalProfit'   => $totalProfit,
        ];
    }

    private function profitExportData(Request $request): array
    {
        $data = $this->profitRows($request);
        $rows = collect($data['rows'])->map(fn ($r) => [
            $r['month'],
            $r['revenue'],
            $r['cogs'],
            $r['profit'],
            $r['noModalRevenue'],
            $r['noModalCount'],
        ]);

        // Baris total
        $rows->push([
            'TOTAL',
            $data['totalRevenue'],
            $data['totalCogs'],
            $data['totalProfit'],
            '',
            '',
        ]);

        $headings = ['Bulan', 'Penjualan (Rp)', 'Modal (Rp)', 'Laba/Rugi (Rp)', 'Penjualan Tanpa Modal (Rp)', 'Jml Item Tanpa Modal'];
        return [$rows, $headings, ['B', 'C', 'D', 'E']];
    }
}
