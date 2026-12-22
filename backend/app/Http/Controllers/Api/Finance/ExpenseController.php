<?php

namespace App\Http\Controllers\Api\Finance;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    // ── Categories ────────────────────────────────────────────────────────────

    public function indexCategories(): JsonResponse
    {
        $cats = ExpenseCategory::orderBy('name')->get(['id', 'name']);
        return response()->json(['data' => $cats]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $v = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:expense_categories,name'],
        ]);
        $cat = ExpenseCategory::create($v);
        return response()->json(['data' => $cat], 201);
    }

    // ── Expenses ──────────────────────────────────────────────────────────────

    public function index(Request $request): JsonResponse
    {
        $q = Expense::with('category', 'createdBy')
            ->when($request->date_from, fn ($q) => $q->whereDate('date', '>=', $request->date_from))
            ->when($request->date_to,   fn ($q) => $q->whereDate('date', '<=', $request->date_to))
            ->when($request->expense_category_id, fn ($q) => $q->where('expense_category_id', $request->expense_category_id));

        // Total = jumlah SEMUA baris yang cocok filter (bukan hanya halaman aktif)
        $total = (clone $q)->sum('amount');

        $q->orderByDesc('date')->orderByDesc('id');

        $pp   = min((int) $request->input('page_size', 50), 200);
        $data = $q->paginate($pp);

        $items = $data->map(fn (Expense $e) => $this->fmt($e));

        return response()->json([
            'items'    => $items,
            'total'    => (float) $total,
            'page'     => $data->currentPage(),
            'pageSize' => $data->perPage(),
            'count'    => $data->total(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate([
            'expense_category_id' => ['required', 'exists:expense_categories,id'],
            'date'                => ['required', 'date'],
            'amount'              => ['required', 'numeric', 'min:0.01'],
            'note'                => ['nullable', 'string', 'max:500'],
        ]);
        $v['created_by'] = $request->user()->id;
        $expense = Expense::create($v);
        return response()->json(['data' => $this->fmt($expense->load('category', 'createdBy'))], 201);
    }

    public function update(Request $request, Expense $expense): JsonResponse
    {
        $v = $request->validate([
            'expense_category_id' => ['sometimes', 'exists:expense_categories,id'],
            'date'                => ['sometimes', 'date'],
            'amount'              => ['sometimes', 'numeric', 'min:0.01'],
            'note'                => ['nullable', 'string', 'max:500'],
        ]);
        $expense->update($v);
        return response()->json(['data' => $this->fmt($expense->load('category', 'createdBy'))]);
    }

    public function destroy(Expense $expense): JsonResponse
    {
        $expense->delete();
        return response()->json(['message' => 'Biaya berhasil dihapus.']);
    }

    private function fmt(Expense $e): array
    {
        return [
            'id'           => $e->id,
            'categoryId'   => $e->expense_category_id,
            'categoryName' => $e->category?->name ?? '—',
            'date'         => $e->date?->toDateString(),
            'amount'       => (float) $e->amount,
            'note'         => $e->note,
            'createdBy'    => $e->createdBy?->name ?? '—',
        ];
    }
}
