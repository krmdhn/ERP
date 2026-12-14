/**
 * Form pembelian (PRD 6.8): multi-produk, konversi satuan otomatis,
 * subtotal per baris, draft (tanpa ubah stok) atau posting
 * (WAITING_RECEIPT; stok naik saat barang diterima).
 */

import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared'
import { Button, Input, Select, Textarea } from '@/components/ui'
import { formatNumberId, formatRupiah, todayIso } from '@/lib'
import { useAuth } from '@/features'
import { useProducts, useProduct } from '@/hooks/useMaster'
import { useSuppliers } from '@/hooks/useMaster'
import { useCreatePurchase } from '@/hooks/useTransactions'
import { useUnits } from '@/hooks/useMaster'
import type { PurchaseItemInput } from '@/types'

interface Line {
  key: number
  productId: number | ''
  unitId: number | ''
  quantity: string
  purchasePrice: string
}

let lineSeq = 1

function LineEditor({
  line,
  productOptions,
  onChange,
  onRemove,
}: {
  line: Line
  productOptions: Array<{ value: string; label: string }>
  onChange: (patch: Partial<Line>) => void
  onRemove: () => void
}) {
  const detail = useProduct(line.productId === '' ? null : Number(line.productId))
  const unitsQuery = useUnits()

  const unitOptions = useMemo(
    () =>
      (detail.data?.units ?? []).map((pu) => {
        const u = unitsQuery.data?.find((x) => x.id === pu.unitId)
        return { value: String(pu.unitId), label: `${u?.name ?? '?'} (×${pu.conversionFactor})` }
      }),
    [detail.data, unitsQuery.data],
  )

  const factor =
    detail.data?.units.find((u) => u.unitId === Number(line.unitId))?.conversionFactor ?? null
  const qty = Number(line.quantity) || 0
  const price = Number(line.purchasePrice) || 0
  const baseQty = factor !== null ? qty * factor : null
  const subtotal = qty * price

  return (
    <li className="grid grid-cols-1 gap-2 rounded-md border border-neutral-200 p-3 md:grid-cols-[2fr_1.4fr_0.8fr_1fr_1fr_auto] md:items-end">
      <Select
        label="Produk"
        value={line.productId === '' ? '' : String(line.productId)}
        onChange={(e) =>
          onChange({
            productId: e.target.value === '' ? '' : Number(e.target.value),
            unitId: '',
            purchasePrice: '',
          })
        }
        options={productOptions}
      />
      <Select
        label="Satuan"
        value={line.unitId === '' ? '' : String(line.unitId)}
        disabled={!detail.data}
        onChange={(e) => {
          const unitId = e.target.value === '' ? '' : Number(e.target.value)
          const price =
            detail.data?.prices.find(
              (p) => p.unitId === unitId && p.priceType === 'purchase',
            )?.amount
          onChange({ unitId, purchasePrice: price !== undefined ? String(price) : '' })
        }}
        options={unitOptions}
      />
      <Input
        label="Jumlah"
        type="number"
        min="1"
        value={line.quantity}
        onChange={(e) => onChange({ quantity: e.target.value })}
      />
      <Input
        label="Harga Beli"
        type="number"
        min="0"
        value={line.purchasePrice}
        onChange={(e) => onChange({ purchasePrice: e.target.value })}
      />
      <div className="text-xs text-neutral-500">
        <p>
          Dasar: {baseQty !== null ? formatNumberId(baseQty) : '—'}
        </p>
        <p className="font-semibold text-neutral-900">{formatRupiah(subtotal)}</p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
        onClick={onRemove}
      >
        Hapus
      </Button>
    </li>
  )
}

export function PurchaseFormPage() {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const [supplierId, setSupplierId] = useState<number | ''>('')
  const [date, setDate] = useState(todayIso())
  const [invoiceNo, setInvoiceNo] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<Line[]>([
    { key: lineSeq++, productId: '', unitId: '', quantity: '', purchasePrice: '' },
  ])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState<'draft' | 'post' | null>(null)

  const suppliersQuery = useSuppliers({ pageSize: 50 })
  const productsQuery = useProducts({ pageSize: 100, status: 'active' })
  const create = useCreatePurchase()

  const canManage = hasPermission('purchases.manage')

  const productOptions = (productsQuery.data?.items ?? []).map((p) => ({
    value: String(p.id),
    label: `${p.sku} — ${p.name}`,
  }))
  const activeSuppliers = (suppliersQuery.data?.items ?? []).filter((s) => s.status === 'active')

  const totals = lines.reduce(
    (acc, l) => {
      const qty = Number(l.quantity) || 0
      const price = Number(l.purchasePrice) || 0
      acc.qty += qty
      acc.amount += qty * price
      return acc
    },
    { qty: 0, amount: 0 },
  )

  const submit = (post: boolean) => {
    setError(null)
    if (supplierId === '') return setError('Supplier wajib dipilih.')
    const valid = lines.filter((l) => l.productId !== '' && l.unitId !== '')
    if (valid.length === 0) return setError('Minimal satu baris produk wajib lengkap.')
    for (const l of lines) {
      if (l.productId !== '' || l.unitId !== '') {
        if (l.productId === '' || l.unitId === '') {
          return setError('Baris produk belum lengkap (produk dan satuan wajib dipilih).')
        }
        if (Number(l.quantity) <= 0) return setError('Jumlah harus lebih besar dari nol.')
        if (l.purchasePrice === '' || Number(l.purchasePrice) < 0) {
          return setError('Harga beli wajib diisi dan tidak boleh negatif.')
        }
      }
    }
    const items: PurchaseItemInput[] = valid.map((l) => ({
      productId: Number(l.productId),
      unitId: Number(l.unitId),
      quantity: Number(l.quantity),
      purchasePrice: Number(l.purchasePrice),
    }))
    setSaving(post ? 'post' : 'draft')
    create.mutate(
      { supplierId: Number(supplierId), date, supplierInvoiceNumber: invoiceNo, notes, items, post },
      {
        onSuccess: (po) => {
          setSaving(null)
          navigate(`/purchases/${po.id}`, { replace: true })
        },
        onError: (e) => {
          setSaving(null)
          setError(e instanceof Error ? e.message : 'Gagal menyimpan transaksi.')
        },
      },
    )
  }

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        submit(true)
      }}
      noValidate
    >
      <PageHeader
        title="Tambah Pembelian"
        description="Draft tidak mengubah stok; stok bertambah saat barang diterima."
        actions={
          <Button type="button" variant="secondary" onClick={() => navigate('/purchases')}>
            Kembali
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <div className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <p className="text-xs text-neutral-500">No. Pembelian</p>
            <p className="text-sm font-medium text-neutral-900">Otomatis dari sistem</p>
          </div>
          <Input label="Tanggal" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          <Select
            label="Supplier"
            required
            value={supplierId === '' ? '' : String(supplierId)}
            onChange={(e) => setSupplierId(e.target.value === '' ? '' : Number(e.target.value))}
            options={activeSuppliers.map((s) => ({ value: String(s.id), label: s.name }))}
          />
          <Input
            label="No. Faktur Supplier (opsional)"
            value={invoiceNo}
            onChange={(e) => setInvoiceNo(e.target.value)}
          />
        </div>

        <fieldset className="rounded-lg border border-neutral-200 bg-white p-4">
          <legend className="px-1 text-sm font-semibold text-neutral-700">Item Produk</legend>
          <ul className="flex flex-col gap-3">
            {lines.map((line) => (
              <LineEditor
                key={line.key}
                line={line}
                productOptions={productOptions}
                onChange={(patch) =>
                  setLines((prev) => prev.map((l) => (l.key === line.key ? { ...l, ...patch } : l)))
                }
                onRemove={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
              />
            ))}
          </ul>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3"
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={() =>
              setLines((prev) => [
                ...prev,
                { key: lineSeq++, productId: '', unitId: '', quantity: '', purchasePrice: '' },
              ])
            }
          >
            Tambah Baris
          </Button>
        </fieldset>

        <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-neutral-200 bg-white p-4">
          <div className="min-w-60">
            <Textarea
              label="Catatan"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div className="text-right">
            <p className="text-xs text-neutral-500">
              Total Jumlah: {formatNumberId(totals.qty)} (satuan transaksi)
            </p>
            <p className="text-lg font-bold text-neutral-900">{formatRupiah(totals.amount)}</p>
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={create.isPending}
            onClick={() => submit(false)}
          >
            Simpan Draft
          </Button>
          <Button type="submit" disabled={!canManage || create.isPending} loading={saving === 'post'}>
            Posting Pembelian
          </Button>
        </div>
      </div>
    </form>
  )
}
