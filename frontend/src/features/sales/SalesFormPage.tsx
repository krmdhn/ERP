/**
 * Form penjualan (PRD 6.9): multi-baris, stok tersedia ditampilkan.
 *
 * Harga jual ditentukan oleh backend (backend price authority, task §2).
 * Frontend menampilkan harga dari master produk sebagai preview —
 * harga aktual yang berlaku dikonfirmasi dan disimpan oleh backend.
 * Frontend TIDAK mengirim selling_price ke API.
 */
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared'
import { Button, Input, Select, Textarea } from '@/components/ui'
import { formatNumberId, formatRupiah, todayIso } from '@/lib'
import { useAuth } from '@/features'
import { useCustomers, useProduct, useProducts, useUnits } from '@/hooks/useMaster'
import { useCreateSale } from '@/hooks/useTransactions'
import { useStockRows } from '@/hooks/useInventory'
import type { SalesItemInput } from '@/types'

interface Line {
  key: number
  productId: number | ''
  unitId: number | ''
  quantity: string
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
  const detail     = useProduct(line.productId === '' ? null : Number(line.productId))
  const unitsQuery = useUnits()
  const stockQuery = useStockRows({
    productId: line.productId === '' ? undefined : Number(line.productId),
    pageSize: 1,
  })
  const stock = stockQuery.data?.items[0]

  const unitOptions = (detail.data?.units ?? []).map((pu) => {
    const u = unitsQuery.data?.find((x) => x.id === pu.unitId)
    return { value: String(pu.unitId), label: `${u?.name ?? '?'} (×${pu.conversionFactor})` }
  })

  // Preview price from master — backend will confirm the authoritative price.
  const previewPrice =
    line.unitId !== ''
      ? detail.data?.prices.find(
          (p) => p.unitId === Number(line.unitId) && p.priceType === 'sale',
        )?.amount
      : undefined

  const factor =
    detail.data?.units.find((u) => u.unitId === Number(line.unitId))?.conversionFactor ?? null
  const qty     = Number(line.quantity) || 0
  const baseQty = factor !== null ? qty * factor : null

  // Show estimated subtotal from master price as preview only
  const estimatedSubtotal = previewPrice !== undefined ? qty * previewPrice : null

  const insufficient =
    stock && baseQty !== null ? baseQty > stock.availableStock : false

  const noPriceWarning =
    line.unitId !== '' && detail.data !== undefined && previewPrice === undefined

  return (
    <li className="grid grid-cols-1 gap-2 rounded-md border border-neutral-200 p-3 md:grid-cols-[2fr_1.4fr_0.9fr_1fr_auto] md:items-end">
      <Select
        label="Produk"
        value={line.productId === '' ? '' : String(line.productId)}
        onChange={(e) =>
          onChange({
            productId: e.target.value === '' ? '' : Number(e.target.value),
            unitId: '',
            quantity: '',
          })
        }
        options={productOptions}
      />
      <Select
        label="Satuan"
        value={line.unitId === '' ? '' : String(line.unitId)}
        disabled={!detail.data}
        onChange={(e) =>
          onChange({ unitId: e.target.value === '' ? '' : Number(e.target.value) })
        }
        options={unitOptions}
      />
      <div>
        <Input
          label="Jumlah"
          type="number"
          min="1"
          value={line.quantity}
          onChange={(e) => onChange({ quantity: e.target.value })}
        />
        <p className="text-xs text-neutral-500">
          Stok: {stock ? `${formatNumberId(stock.availableStock)} ${stock.baseUnit}` : '—'}
        </p>
      </div>
      <div className="flex flex-col gap-1 text-xs">
        <p className="text-neutral-500">
          Harga jual:{' '}
          {previewPrice !== undefined
            ? formatRupiah(previewPrice)
            : line.unitId !== ''
              ? '—'
              : ''}
        </p>
        {noPriceWarning ? (
          <p className="font-semibold text-warning-700">
            Harga jual belum dikonfigurasi
          </p>
        ) : null}
        {insufficient ? (
          <p className="font-semibold text-destructive-600">Stok tidak cukup</p>
        ) : null}
        <p className="text-neutral-500">
          Dasar: {baseQty !== null ? formatNumberId(baseQty) : '—'}
        </p>
        {estimatedSubtotal !== null ? (
          <p className="font-semibold text-neutral-900">
            ≈ {formatRupiah(estimatedSubtotal)}
          </p>
        ) : null}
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

export function SalesFormPage() {
  const navigate          = useNavigate()
  const { hasPermission } = useAuth()
  const [customerId, setCustomerId] = useState<number | ''>('')
  const [date, setDate]             = useState(todayIso())
  const [notes, setNotes]           = useState('')
  const [lines, setLines]           = useState<Line[]>([
    { key: lineSeq++, productId: '', unitId: '', quantity: '' },
  ])
  const [error, setError] = useState<string | null>(null)

  const customersQuery = useCustomers({ pageSize: 50 })
  const productsQuery  = useProducts({ pageSize: 100, status: 'active' })
  const create         = useCreateSale()
  const canManage      = hasPermission('sales.manage')

  const productOptions = (productsQuery.data?.items ?? []).map((p) => ({
    value: String(p.id),
    label: `${p.sku} — ${p.name}`,
  }))
  const activeCustomers = (customersQuery.data?.items ?? []).filter((c) => c.status === 'active')

  const validLines = lines.filter((l) => l.productId !== '' && l.unitId !== '')

  const submit = (post: boolean) => {
    setError(null)
    if (customerId === '') return setError('Pelanggan wajib dipilih.')
    if (validLines.length === 0) return setError('Minimal satu baris produk wajib lengkap.')
    for (const l of lines) {
      if (l.productId !== '' || l.unitId !== '') {
        if (l.productId === '' || l.unitId === '') {
          return setError('Baris produk belum lengkap — pilih produk dan satuan.')
        }
        if (Number(l.quantity) <= 0) return setError('Jumlah harus lebih besar dari nol.')
      }
    }

    const items: SalesItemInput[] = validLines.map((l) => ({
      productId: Number(l.productId),
      unitId:    Number(l.unitId),
      quantity:  Number(l.quantity),
      // selling_price NOT sent — backend resolves authoritative price
    }))

    create.mutate(
      { customerId: Number(customerId), date, notes, items, post },
      {
        onSuccess: (so) => navigate(`/sales/${so.id}`, { replace: true }),
        onError:   (e)  =>
          setError(e instanceof Error ? e.message : 'Gagal menyimpan transaksi.'),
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
        title="Tambah Penjualan"
        description="Harga jual ditentukan oleh sistem berdasarkan master produk pada tanggal transaksi."
        actions={
          <Button type="button" variant="secondary" onClick={() => navigate('/sales')}>
            Kembali
          </Button>
        }
      />
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-neutral-500">No. Penjualan</p>
            <p className="text-sm font-medium text-neutral-900">Otomatis dari sistem</p>
          </div>
          <Input
            label="Tanggal"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <Select
            label="Pelanggan"
            required
            value={customerId === '' ? '' : String(customerId)}
            onChange={(e) =>
              setCustomerId(e.target.value === '' ? '' : Number(e.target.value))
            }
            options={activeCustomers.map((c) => ({ value: String(c.id), label: c.name }))}
          />
        </div>

        <fieldset className="rounded-lg border border-neutral-200 bg-white p-4">
          <legend className="px-1 text-sm font-semibold text-neutral-700">Item Produk</legend>
          <p className="mb-2 text-xs text-neutral-500">
            Harga yang ditampilkan adalah preview dari master produk. Harga efektif dikonfirmasi backend.
          </p>
          <ul className="flex flex-col gap-3">
            {lines.map((line) => (
              <LineEditor
                key={line.key}
                line={line}
                productOptions={productOptions}
                onChange={(patch) =>
                  setLines((prev) =>
                    prev.map((l) => (l.key === line.key ? { ...l, ...patch } : l)),
                  )
                }
                onRemove={() =>
                  setLines((prev) => prev.filter((l) => l.key !== line.key))
                }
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
                { key: lineSeq++, productId: '', unitId: '', quantity: '' },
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
              {validLines.length} produk dipilih
            </p>
            <p className="text-xs text-neutral-400">
              Total dikonfirmasi setelah posting
            </p>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700"
          >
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
          <Button
            type="submit"
            disabled={!canManage || create.isPending}
            loading={create.isPending}
          >
            Posting Penjualan
          </Button>
        </div>
      </div>
    </form>
  )
}
