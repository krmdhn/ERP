<?php

namespace App\Http\Controllers\Api\Report;

use App\Exports\GenericExport;
use App\Http\Controllers\Api\Inventory\MovementController;
use App\Http\Controllers\Controller;
use App\Models\Expense;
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
        $isAdmin    = ! $canFinance;
        $items      = $this->stockRows($request, $canFinance, $isAdmin);

        $response = ['data' => $items->values()];
        if ($canFinance) {
            $response['totalInventoryValue'] = (float) $items->sum('inventoryValue');
        }
        return response()->json($response);
    }

    public function movements(Request $request): JsonResponse
    {
        $items = $this->movementRows($request, ! $request->user()->can('finance.view'));
        return response()->json(['data' => $items->values()]);
    }

    public function sales(Request $request): JsonResponse
    {
        $canFinance = $request->user()->can('finance.view');
        $rows       = $this->salesRows($request, $canFinance, ! $canFinance);

        $response = ['data' => $rows->values()];
        if ($canFinance) {
            $response['totalProfit'] = (float) $rows
                ->filter(fn ($r) => isset($r['profit']))
                ->sum('profit');
        }
        return response()->json($response);
    }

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
        $isAdmin    = ! $canFinance;

        if ($report === 'profit' && ! $canFinance) {
            abort(403, 'Akses laporan laba rugi membutuhkan izin finance.view.');
        }

        [$rows, $headings, $moneyLetters] = match ($report) {
            'stock'     => $this->stockExportData($request, $canFinance, $isAdmin),
            'movements' => $this->movementsExportData($request, $isAdmin),
            'sales'     => $this->salesExportData($request, $canFinance, $isAdmin),
            'profit'    => $this->profitExportData($request),
        };

        $export     = new GenericExport($rows, $headings, [], $moneyLetters);
        $filename   = "laporan-{$report}-" . now()->format('Ymd-His') . ".{$format}";
        $writerType = $format === 'csv' ? \Maatwebsite\Excel\Excel::CSV : \Maatwebsite\Excel\Excel::XLSX;

        return Excel::download($export, $filename, $writerType);
    }

    // ── Helpers: data builders ────────────────────────────────────────────────

    private function stockRows(Request $request, bool $canFinance, bool $isAdmin = false): Collection
    {
        return Product::with(['category', 'baseUnit', 'stockBalance'])
            ->when($request->category_id, fn ($q) => $q->where('category_id', $request->category_id))
            ->when($request->product_id,  fn ($q) => $q->where('id', $request->product_id))
            ->orderBy('name')
            ->get()
            ->map(function (Product $p) use ($canFinance, $isAdmin) {
                $available   = (float) ($p->stockBalance?->quantity_base ?? 0);
                $marketStock = (float) ($p->stockBalance?->market_quantity_base ?? 0);

                if ($isAdmin) {
                    // Admin: só stok pasar, status dari stok pasar
                    $status = $marketStock <= $p->minimum_stock ? 'low' : 'normal';
                    return [
                        'productId'    => $p->id,
                        'sku'          => $p->sku,
                        'name'         => $p->name,
                        'categoryId'   => $p->category_id,
                        'categoryName' => $p->category?->name ?? '—',
                        'marketStock'  => $marketStock,
                        'baseUnit'     => $p->baseUnit?->abbreviation ?? '?',
                        'minimumStock' => $p->minimum_stock,
                        'status'       => $status,
                    ];
                }

                $row = [
                    'productId'      => $p->id,
                    'sku'            => $p->sku,
                    'name'           => $p->name,
                    'categoryId'     => $p->category_id,
                    'categoryName'   => $p->category?->name ?? '—',
                    'availableStock' => $available,
                    'marketStock'    => $marketStock,
                    'baseUnit'       => $p->baseUnit?->abbreviation ?? '?',
                    'minimumStock'   => $p->minimum_stock,
                    'status'         => $available <= $p->minimum_stock ? 'low' : 'normal',
                ];
                if ($canFinance) {
                    $avgCost       = (float) ($p->stockBalance?->avg_cost ?? 0);
                    $marketAvgCost = (float) ($p->stockBalance?->market_avg_cost ?? 0);
                    $gudangValue   = (float) bcmul((string) $available,  (string) $avgCost,       2);
                    $marketValue   = (float) bcmul((string) $marketStock, (string) $marketAvgCost, 2);
                    $row['avgCost']        = $avgCost;
                    $row['marketAvgCost']  = $marketAvgCost;
                    $row['inventoryValue'] = $gudangValue + $marketValue;
                }
                return $row;
            });
    }

    private function movementRows(Request $request, bool $isAdmin = false): Collection
    {
        $q = StockMovement::with(['product', 'unit', 'createdBy']);

        // Admin: hanya movement pasar
        if ($isAdmin) {
            $q->where('location', 'pasar');
        }

        return $q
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
                'movementLabel'   => MovementController::movementLabelStatic($m),
                'quantity'        => (float) $m->quantity,
                'unit'            => $m->unit?->abbreviation ?? '?',
                'quantityBase'    => (float) $m->quantity_base,
                'location'        => $m->location ?? 'gudang',
                'description'     => $m->description ?? $m->reference_number,
                'createdBy'       => $m->createdBy?->name ?? '—',
            ]);
    }

    private function salesRows(Request $request, bool $canFinance, bool $isAdmin = false): Collection
    {
        $q = SalesOrder::with(['customer', 'items.product', 'items.unit'])
            ->where('status', 'COMPLETED');

        // Admin: hanya pasar
        if ($isAdmin) {
            $q->where('location', 'pasar');
        } else {
            $q->when($request->location, fn ($q) => $q->where('location', $request->location));
        }

        return $q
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
                        $isMarket = ($so->location ?? 'gudang') === 'pasar';
                        $row = [
                            'date'          => $so->date?->toDateString(),
                            'salesNumber'   => $so->sales_number,
                            'customerName'  => $so->display_name,
                            'location'      => $so->location ?? 'gudang',
                            'locationLabel' => $isMarket ? 'Terjual di Pasar' : 'Terjual di Gudang',
                            'productName'   => $i->product?->name ?? '—',
                            'quantity'      => (float) $i->quantity,
                            'unit'          => $i->unit?->abbreviation ?? '?',
                            'sellingPrice'  => (float) $i->selling_price,
                            'subtotal'      => (float) $i->subtotal,
                        ];
                        if ($canFinance) {
                            $unitCost = (float) ($i->unit_cost ?? 0);
                            if ($unitCost > 0) {
                                $cogs   = (float) bcmul(bcmul((string) $unitCost, (string) $i->quantity, 4), (string) $i->conversion_factor, 2);
                                $profit = (float) bcsub((string) $i->subtotal, (string) $cogs, 2);
                                $row['unitCost'] = $unitCost;
                                $row['cogs']     = $cogs;
                                $row['profit']   = $profit;
                            }
                        }
                        return $row;
                    });
            });
    }

    // ── Export data wrappers ──────────────────────────────────────────────────

    private function stockExportData(Request $request, bool $canFinance, bool $isAdmin = false): array
    {
        $rows = $this->stockRows($request, $canFinance, $isAdmin)->map(function ($r) use ($canFinance, $isAdmin) {
            if ($isAdmin) {
                return [
                    $r['sku'],
                    $r['name'],
                    $r['categoryName'],
                    $r['marketStock'],
                    $r['baseUnit'],
                    $r['minimumStock'],
                    $r['status'] === 'low' ? 'Stok Rendah' : 'Normal',
                ];
            }
            $row = [
                $r['sku'],
                $r['name'],
                $r['categoryName'],
                $r['availableStock'],
                $r['marketStock'],
                $r['baseUnit'],
                $r['minimumStock'],
                $r['status'] === 'low' ? 'Stok Rendah' : 'Normal',
            ];
            if ($canFinance) {
                $row[] = $r['avgCost'];
                $row[] = $r['marketAvgCost'];
                $row[] = $r['inventoryValue'];
            }
            return $row;
        });

        if ($isAdmin) {
            $headings = ['SKU', 'Nama Produk', 'Kategori', 'Stok Pasar', 'Satuan', 'Min. Stok', 'Status'];
            return [$rows, $headings, ['D']];
        }

        $headings = ['SKU', 'Nama Produk', 'Kategori', 'Stok Gudang', 'Stok Pasar', 'Satuan', 'Min. Stok', 'Status'];
        $money    = ['D', 'E'];
        if ($canFinance) {
            $headings[] = 'Modal Gudang/pcs';
            $headings[] = 'Modal Pasar/pcs';
            $headings[] = 'Nilai Persediaan';
            $money[]    = 'I';
            $money[]    = 'J';
            $money[]    = 'K';

            $totalValue = $this->stockRows($request, true, false)->sum('inventoryValue');
            $totalRow   = array_fill(0, count($headings), '');
            $totalRow[0]                    = 'TOTAL';
            $totalRow[count($headings) - 1] = $totalValue;
            $rows->push($totalRow);
        }
        return [$rows, $headings, $money];
    }

    private function movementsExportData(Request $request, bool $isAdmin = false): array
    {
        $rows = $this->movementRows($request, $isAdmin)->map(fn ($r) => [
            $r['date'],
            $r['referenceNumber'],
            $r['productName'],
            $r['movementLabel'],
            $r['quantity'],
            $r['unit'],
            $r['quantityBase'],
            $r['location'],
            $r['description'],
            $r['createdBy'],
        ]);
        $headings = ['Tanggal', 'No. Referensi', 'Produk', 'Jenis', 'Jumlah', 'Satuan', 'Jumlah Dasar', 'Lokasi', 'Keterangan', 'Oleh'];
        return [$rows, $headings, ['E', 'G']];
    }

    private function salesExportData(Request $request, bool $canFinance, bool $isAdmin = false): array
    {
        $rows = $this->salesRows($request, $canFinance, $isAdmin)->map(function ($r) use ($canFinance) {
            $row = [
                $r['date'],
                $r['salesNumber'],
                $r['customerName'],
                $r['locationLabel'],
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

        $headings = ['Tanggal', 'No. Penjualan', 'Pelanggan', 'Lokasi', 'Produk', 'Jumlah', 'Satuan', 'Harga Jual', 'Subtotal'];
        $money    = ['H', 'I'];
        if ($canFinance) {
            $headings[] = 'Modal';
            $headings[] = 'Laba';
            $money[]    = 'J';
            $money[]    = 'K';

            $allRows       = $this->salesRows($request, true, false);
            $totalSubtotal = $allRows->sum('subtotal');
            $totalCogs     = $allRows->filter(fn ($r) => isset($r['cogs']))->sum('cogs');
            $totalProfit   = $allRows->filter(fn ($r) => isset($r['profit']))->sum('profit');

            $totalRow     = array_fill(0, count($headings), '');
            $totalRow[0]  = 'TOTAL';
            $totalRow[8]  = $totalSubtotal;
            $totalRow[9]  = $totalCogs ?: null;
            $totalRow[10] = $totalProfit ?: null;
            $rows->push($totalRow);
        }
        return [$rows, $headings, $money];
    }

    private function profitRows(Request $request): array
    {
        $dateFrom = $request->date_from;
        $dateTo   = $request->date_to;

        // ── Sales items ───────────────────────────────────────────────────────
        $items = SalesOrderItem::with('salesOrder')
            ->whereHas('salesOrder', function ($q) use ($dateFrom, $dateTo) {
                $q->where('status', 'COMPLETED');
                if ($dateFrom) $q->whereDate('date', '>=', $dateFrom);
                if ($dateTo)   $q->whereDate('date', '<=', $dateTo);
            })
            ->get();

        $byMonth = [];

        foreach ($items as $item) {
            $month = $item->salesOrder->date->format('Y-m');
            if (! isset($byMonth[$month])) {
                $byMonth[$month] = $this->emptyMonthBucket($month);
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

        // ── Expenses ──────────────────────────────────────────────────────────
        $expenses = Expense::with('category')
            ->when($dateFrom, fn ($q) => $q->whereDate('date', '>=', $dateFrom))
            ->when($dateTo,   fn ($q) => $q->whereDate('date', '<=', $dateTo))
            ->get();

        foreach ($expenses as $exp) {
            $month = $exp->date->format('Y-m');
            if (! isset($byMonth[$month])) {
                $byMonth[$month] = $this->emptyMonthBucket($month);
            }
            $byMonth[$month]['expenses'] = bcadd(
                $byMonth[$month]['expenses'],
                (string) $exp->amount,
                2
            );
            // group by category
            $catName = $exp->category?->name ?? 'Lain-lain';
            $byMonth[$month]['expensesByCategory'][$catName] =
                bcadd(
                    $byMonth[$month]['expensesByCategory'][$catName] ?? '0.00',
                    (string) $exp->amount,
                    2
                );
        }

        ksort($byMonth);

        $rows = array_values(array_map(function ($r) {
            $profit    = (float) $r['profit'];
            $expenses  = (float) $r['expenses'];
            $netProfit = $profit - $expenses;
            $catFormatted = array_map(fn ($v) => (float) $v, $r['expensesByCategory']);
            return [
                'month'              => $r['month'],
                'revenue'            => (float) $r['revenue'],
                'cogs'               => (float) $r['cogs'],
                'profit'             => $profit,
                'expenses'           => $expenses,
                'netProfit'          => $netProfit,
                'noModalCount'       => $r['noModalCount'],
                'noModalRevenue'     => (float) $r['noModalRevenue'],
                'expensesByCategory' => $catFormatted,
            ];
        }, $byMonth));

        $totalRevenue   = array_sum(array_column($rows, 'revenue'));
        $totalCogs      = array_sum(array_column($rows, 'cogs'));
        $totalProfit    = $totalRevenue - $totalCogs;
        $totalExpenses  = array_sum(array_column($rows, 'expenses'));
        $totalNetProfit = $totalProfit - $totalExpenses;

        // Aggregate expensesByCategory across all months
        $allCats = [];
        foreach ($rows as $r) {
            foreach ($r['expensesByCategory'] as $cat => $val) {
                $allCats[$cat] = ($allCats[$cat] ?? 0) + $val;
            }
        }

        return [
            'rows'               => $rows,
            'totalRevenue'       => $totalRevenue,
            'totalCogs'          => $totalCogs,
            'totalProfit'        => $totalProfit,
            'totalExpenses'      => $totalExpenses,
            'totalNetProfit'     => $totalNetProfit,
            'expensesByCategory' => $allCats,
        ];
    }

    private function emptyMonthBucket(string $month): array
    {
        return [
            'month'              => $month,
            'revenue'            => '0.00',
            'cogs'               => '0.00',
            'profit'             => '0.00',
            'expenses'           => '0.00',
            'noModalCount'       => 0,
            'noModalRevenue'     => '0.00',
            'expensesByCategory' => [],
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
            $r['expenses'],
            $r['netProfit'],
            $r['noModalRevenue'],
            $r['noModalCount'],
        ]);

        $rows->push([
            'TOTAL',
            $data['totalRevenue'],
            $data['totalCogs'],
            $data['totalProfit'],
            $data['totalExpenses'],
            $data['totalNetProfit'],
            '',
            '',
        ]);

        // ── Rincian Biaya per kategori — nominal di kolom Biaya (index 4) ─────
        $expenseRows = $data['expensesByCategory'] ?? [];
        if (count($expenseRows) > 0) {
            $rows->push(array_fill(0, 8, ''));
            $rows->push(['Rincian Biaya', '', '', '', '', '', '', '']);
            foreach ($expenseRows as $categoryName => $amount) {
                $row    = array_fill(0, 8, '');
                $row[0] = $categoryName;
                $row[4] = $amount;
                $rows->push($row);
            }
        }

        $headings = [
            'Bulan', 'Penjualan (Rp)', 'Modal (Rp)', 'Laba Kotor (Rp)',
            'Biaya (Rp)', 'Laba Bersih (Rp)',
            'Penjualan Tanpa Modal (Rp)', 'Jml Item Tanpa Modal',
        ];
        return [$rows, $headings, ['B', 'C', 'D', 'E', 'F', 'G']];
    }
}
