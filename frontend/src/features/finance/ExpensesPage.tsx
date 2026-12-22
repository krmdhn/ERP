/**
 * Halaman Biaya Operasional (/expenses, finance.view).
 * Form tambah/ubah, daftar dengan filter tanggal + kategori, hapus dengan ConfirmDialog.
 */
import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { PageHeader, Pagination } from '@/components/shared'
import { Button, ConfirmDialog, Input, NumberInput, Select } from '@/components/ui'
import { formatDateId, formatRupiah, todayIso } from '@/lib'
import { ReportToolbar } from '@/features/reports/ReportToolbar'
import {
  useExpenseCategories,
  useCreateExpenseCategory,
  useExpenses,
  useCreateExpense,
  useUpdateExpense,
  useDeleteExpense,
} from '@/hooks/useExpenses'
import type { Expense, ExpenseInput } from '@/services/expenseService'

// ── Form ──────────────────────────────────────────────────────────────────────

function ExpenseForm({
  initial,
  categoryOptions,
  onSaved,
  onCancel,
  newCategoryMode,
  onToggleNewCategory,
}: {
  initial?: Expense
  categoryOptions: Array<{ value: string; label: string }>
  onSaved: () => void
  onCancel: () => void
  newCategoryMode: boolean
  onToggleNewCategory: (v: boolean) => void
}) {
  const [catId,     setCatId]     = useState<number | ''>(initial?.categoryId ?? '')
  const [date,      setDate]      = useState(initial?.date ?? todayIso())
  const [amount,    setAmount]    = useState(initial ? String(initial.amount) : '')
  const [note,      setNote]      = useState(initial?.note ?? '')
  const [newCatName, setNewCatName] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const createExp  = useCreateExpense()
  const updateExp  = useUpdateExpense()
  const createCat  = useCreateExpenseCategory()

  const saving = createExp.isPending || updateExp.isPending || createCat.isPending

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)

    let resolvedCatId = catId

    if (newCategoryMode) {
      if (!newCatName.trim()) { setErr('Nama kategori baru wajib diisi.'); return }
      try {
        const cat = await createCat.mutateAsync(newCatName.trim())
        resolvedCatId = cat.id
        onToggleNewCategory(false)
        setNewCatName('')
      } catch (e2) {
        setErr(e2 instanceof Error ? e2.message : 'Gagal membuat kategori.')
        return
      }
    }

    if (!resolvedCatId) { setErr('Pilih kategori.'); return }
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) { setErr('Nominal harus lebih dari nol.'); return }
    if (!date) { setErr('Tanggal wajib diisi.'); return }

    const input: ExpenseInput = {
      expenseCategoryId: Number(resolvedCatId),
      date,
      amount: amt,
      note: note.trim() || undefined,
    }

    try {
      if (initial) {
        await updateExp.mutateAsync({ id: initial.id, input })
      } else {
        await createExp.mutateAsync(input)
      }
      onSaved()
    } catch (e3) {
      setErr(e3 instanceof Error ? e3.message : 'Gagal menyimpan.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-neutral-200 bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold text-neutral-900">
        {initial ? 'Ubah Biaya' : 'Tambah Biaya'}
      </h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Tanggal" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />

        {/* Kategori atau input kategori baru */}
        {newCategoryMode ? (
          <div className="flex flex-col gap-1">
            <Input
              label="Nama Kategori Baru"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="mis. Iklan"
            />
            <button
              type="button"
              className="text-left text-xs text-primary-600 hover:underline"
              onClick={() => { onToggleNewCategory(false); setNewCatName('') }}
            >
              ← Pilih kategori yang ada
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <Select
              label="Kategori"
              required
              value={catId === '' ? '' : String(catId)}
              onChange={(e) => setCatId(e.target.value === '' ? '' : Number(e.target.value))}
              options={[{ value: '', label: '— Pilih —' }, ...categoryOptions]}
            />
            <button
              type="button"
              className="text-left text-xs text-primary-600 hover:underline"
              onClick={() => onToggleNewCategory(true)}
            >
              + Tambah kategori baru
            </button>
          </div>
        )}

        <NumberInput
          label="Nominal (Rp)"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="mis. 500000"
        />
        <Input
          label="Catatan (opsional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="mis. Tagihan bulan ini"
        />
      </div>
      {err && <p role="alert" className="mt-2 text-sm text-destructive-600">{err}</p>}
      <div className="mt-3 flex gap-2">
        <Button type="submit" size="sm" loading={saving}>
          {initial ? 'Simpan Perubahan' : 'Tambah'}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
          Batal
        </Button>
      </div>
    </form>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function ExpensesPage() {
  const [dateFrom, setDateFrom]   = useState<string>('')
  const [dateTo,   setDateTo]     = useState<string>('')
  const [catFilter, setCatFilter] = useState<number | ''>('')
  const [page, setPage]           = useState(1)
  const [showForm,  setShowForm]  = useState(false)
  const [editing,   setEditing]   = useState<Expense | null>(null)
  const [deleting,  setDeleting]  = useState<Expense | null>(null)
  const [newCatMode, setNewCatMode] = useState(false)

  const catsQuery = useExpenseCategories()
  const listQuery = useExpenses({
    dateFrom:           dateFrom || undefined,
    dateTo:             dateTo   || undefined,
    expenseCategoryId:  catFilter === '' ? undefined : catFilter,
    page,
    pageSize:           10,
  })
  const deleteExp = useDeleteExpense()

  const catOptions = (catsQuery.data ?? []).map((c) => ({
    value: String(c.id),
    label: c.name,
  }))

  const rows        = listQuery.data?.items ?? []
  const totalAmount = listQuery.data?.total ?? 0

  const closeForm = () => { setShowForm(false); setEditing(null); setNewCatMode(false) }

  return (
    <div className="flex flex-col gap-4">
      <ReportToolbar
        report="stock"
        filter={{}}
        onChange={() => {}}
        hideProductCategory
        hideExport
      />
      <PageHeader
        title="Biaya Operasional"
        description="Catat pengeluaran operasional untuk laporan laba bersih."
        actions={
          !showForm && !editing ? (
            <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setShowForm(true)}>
              Tambah Biaya
            </Button>
          ) : null
        }
      />

      {/* Form tambah */}
      {showForm && !editing && (
        <ExpenseForm
          categoryOptions={catOptions}
          onSaved={() => { setShowForm(false); setNewCatMode(false) }}
          onCancel={closeForm}
          newCategoryMode={newCatMode}
          onToggleNewCategory={setNewCatMode}
        />
      )}

      {/* Form ubah */}
      {editing && (
        <ExpenseForm
          initial={editing}
          categoryOptions={catOptions}
          onSaved={closeForm}
          onCancel={closeForm}
          newCategoryMode={newCatMode}
          onToggleNewCategory={setNewCatMode}
        />
      )}

      {/* Filter */}
      <div className="flex flex-wrap gap-3 rounded-lg border border-neutral-200 bg-white p-3">
        <div className="w-40">
          <Input label="Dari" type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} />
        </div>
        <div className="w-40">
          <Input label="Sampai" type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} />
        </div>
        <div className="w-48">
          <Select
            label="Kategori"
            value={catFilter === '' ? '' : String(catFilter)}
            onChange={(e) => { setCatFilter(e.target.value === '' ? '' : Number(e.target.value)); setPage(1) }}
            options={[{ value: '', label: 'Semua' }, ...catOptions]}
          />
        </div>
      </div>

      {/* Tabel */}
      <div className="rounded-lg border border-neutral-200 bg-white overflow-x-auto">
        {listQuery.isPending ? (
          <p className="p-6 text-sm text-neutral-500">Memuat…</p>
        ) : listQuery.isError ? (
          <p className="p-6 text-sm text-destructive-600">
            {listQuery.error instanceof Error ? listQuery.error.message : 'Gagal memuat.'}
          </p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm text-neutral-500">Tidak ada biaya untuk filter ini.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2.5">Tanggal</th>
                <th className="px-4 py-2.5">Kategori</th>
                <th className="px-4 py-2.5 text-right">Nominal</th>
                <th className="px-4 py-2.5">Catatan</th>
                <th className="px-4 py-2.5">Oleh</th>
                <th className="px-4 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((e) => (
                <tr key={e.id} className="hover:bg-neutral-50">
                  <td className="whitespace-nowrap px-4 py-2.5">{formatDateId(e.date)}</td>
                  <td className="px-4 py-2.5 font-medium">{e.categoryName}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">{formatRupiah(e.amount)}</td>
                  <td className="px-4 py-2.5 text-neutral-500">{e.note ?? '—'}</td>
                  <td className="px-4 py-2.5 text-neutral-400 text-xs">{e.createdBy}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    <button
                      type="button"
                      className="mr-2 text-primary-600 hover:text-primary-700"
                      onClick={() => { setEditing(e); setShowForm(false) }}
                      title="Ubah"
                    >
                      <Pencil className="inline h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="text-destructive-600 hover:text-destructive-700"
                      onClick={() => setDeleting(e)}
                      title="Hapus"
                    >
                      <Trash2 className="inline h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-neutral-300 bg-neutral-50">
              <tr>
                <td colSpan={2} className="px-4 py-2.5 text-sm font-semibold">Total</td>
                <td className="px-4 py-2.5 text-right text-sm font-bold">{formatRupiah(totalAmount)}</td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Pagination */}
      {listQuery.data ? (
        <Pagination
          page={listQuery.data.page}
          pageSize={listQuery.data.pageSize}
          total={listQuery.data.count ?? listQuery.data.total}
          onPageChange={setPage}
        />
      ) : null}

      {/* Konfirmasi hapus */}
      <ConfirmDialog
        open={deleting !== null}
        title="Hapus Biaya"
        message={`Hapus biaya ${deleting?.categoryName} senilai ${deleting ? formatRupiah(deleting.amount) : ''}? Tindakan tidak bisa dibatalkan.`}
        destructive
        loading={deleteExp.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          deleteExp.mutate(deleting.id, {
            onSuccess: () => setDeleting(null),
            onError:   () => setDeleting(null),
          })
        }}
      />
    </div>
  )
}
