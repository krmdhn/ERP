/**
 * Form penjualan: pilih lokasi (Gudang/Pasar), multi-baris produk.
 * Stok, peringatan, dan modal mengikuti lokasi yang dipilih.
 * ?location=pasar pada URL mengisi nilai awal lokasi.
 */
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared'
import { Button, Input, NumberInput, Select, Textarea } from '@/components/ui'
import { formatNumberId, formatRupiah, todayIso } from '@/lib'
import { useAuth } from '@/features'
import { useProduct, useProducts, useUnits } from '@/hooks/useMaster'
import { useCreateSale } from '@/hooks/useTransactions'
import { useStockRows } from '@/hooks/useInventory'
import type { SalesItemInput } from '@/types'

type SalesLocation = 'gudang' | 'pasar'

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
  canFinance,
  location,
  onChange,
  onRemove,
}: {
  line: Line
  productOptions: Array<{ value: string; label: string }>
  canFinance: boolean
  location: SalesLocation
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

  const estimatedSubtotal = previewPrice !== undefined ? qty * previewPrice : null

  // Stok dan modal bergantung lokasi
  const availableForLocation =
    location === 'pasar'
      ? (stock?.marketStock ?? 0)
      : (stock?.availableStock ?? 0)

  const avgCostForLocation =
    canFinance
      ? location === 'pasar'
        ? (stock?.marketAvgCost ?? 0)
        : (stock?.avgCost ?? 0)
      : 0

  const modalPerSatuan =
    canFinance && avgCostForLocation > 0 && factor !== null
      ? avgCostForLocation * factor
      : null

  const marginPerSatuan =
    modalPerSatuan !== null && previewPrice !== undefined
      ? previewPrice - modalPerSatuan
      : null

  const insufficient =
    stock && baseQty !== null ? baseQty > availableForLocation : false

  const noPriceWarning =
    line.unitId !== '' && detail.data !== undefined && previewPrice === undefined

  return (
    <li className="rounded-md border border-neutral-200 bg-white p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1.2fr_0.8fr_auto] sm:items-end">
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
        <NumberInput
          label="Jumlah"
          value={line.quantity}
          onChange={(e) => onChange({ quantity: e.target.value })}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          onClick={onRemove}
          className="mb-0.5 self-end"
        >
          Hapus
        </Button>
      </div>

      {(line.productId !== '' || line.unitId !== '') && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-neutral-100 pt-2 text-xs">
          {/* Stok sesuai lokasi */}
          <span className="text-neutral-500">
            Stok {location === 'pasar' ? 'pasar' : 'gudang'}:{' '}
            <span className="font-medium text-neutral-700">
              {stock
                ? `${formatNumberId(availableForLocation)} ${stock.baseUnit}`
                : '—'}
            </span>
          </span>

          {line.unitId !== '' && (
            <span className="text-neutral-500">
              Harga jual:{' '}
              <span className="font-medium text-neutral-700">
                {previewPrice !== undefined ? formatRupiah(previewPrice) : '—'}
              </span>
            </span>
          )}

          {baseQty !== null && (
            <span className="text-neutral-500">
              Dasar:{' '}
              <span className="font-medium text-neutral-700">{formatNumberId(baseQty)}</span>
            </span>
          )}

          {estimatedSubtotal !== null && (
            <span className="font-semibold text-neutral-900">
              ≈ {formatRupiah(estimatedSubtotal)}
            </span>
          )}

          {canFinance && line.unitId !== '' && (
            <>
              <span className="text-neutral-500">
                Modal:{' '}
                <span className="font-medium text-neutral-700">
                  {modalPerSatuan !== null ? formatRupiah(modalPerSatuan) : '—'}
                </span>
              </span>
              {marginPerSatuan !== null && (
                <span
                  className={
                    marginPerSatuan >= 0
                      ? 'font-semibold text-success-700'
                      : 'font-semibold text-destructive-600'
                  }
                >
                  Margin: {formatRupiah(marginPerSatuan)}
                  {previewPrice && previewPrice > 0
                    ? ` (${Math.round((marginPerSatuan / previewPrice) * 100)}%)`
                    : ''}
                </span>
              )}
            </>
          )}

          {noPriceWarning && (
            <span className="font-semibold text-warning-700">⚠ Harga jual belum dikonfigurasi</span>
          )}
          {insufficient && (
            <span className="font-semibold text-destructive-600">
              ⚠ Stok {location === 'pasar' ? 'pasar' : 'gudang'} tidak cukup
            </span>
          )}
        </div>
      )}
    </li>
  )
}

export function SalesFormPage({ location: lockedLocation }: { location?: 'gudang' | 'pasar' }) {
  const navigate          = useNavigate()
  const [searchParams]    = useSearchParams()
  const { hasPermission } = useAuth()

  const isPasar      = lockedLocation === 'pasar'
  const basePath     = isPasar ? '/pasar/penjualan' : '/sales'
  const listPath     = basePath
  const locationLocked = !!lockedLocation

  const initialLocation = lockedLocation
    ?? ((searchParams.get('location') === 'pasar' ? 'pasar' : 'gudang') as SalesLocation)

  const [customerName, setCustomerName] = useState('')
  const [date, setDate]       = useState(todayIso())
  const [notes, setNotes]     = useState('')
  const [location, setLocation] = useState<SalesLocation>(initialLocation)
  const [lines, setLines]     = useState<Line[]>([
    { key: lineSeq++, productId: '', unitId: '', quantity: '' },
  ])
  const [error, setError] = useState<string | null>(null)

  const productsQuery = useProducts({ pageSize: 100, status: 'active' })
  const create        = useCreateSale()
  const canManage     = hasPermission('sales.manage')
  const canFinance    = hasPermission('finance.view')

  const productOptions = (productsQuery.data?.items ?? []).map((p) => ({
    value: String(p.id),
    label: `${p.sku} — ${p.name}`,
  }))

  const validLines = lines.filter((l) => l.productId !== '' && l.unitId !== '')

  const submit = (post: boolean, printAfter = false) => {
    setError(null)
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
    }))

    create.mutate(
      { customerName: customerName.trim() || undefined, date, notes, location, items, post },
      {
        onSuccess: (so) => {
          if (printAfter && so.id) {
            navigate(`${basePath}/${so.id}?print=1`, { replace: true })
          } else {
            navigate(`${basePath}/${so.id}`, { replace: true })
          }
        },
        onError: (e) =>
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
          <Button type="button" variant="secondary" onClick={() => navigate(listPath)}>
            Kembali
          </Button>
        }
      />
      <div className="flex flex-col gap-4">
        <div className={`grid gap-4 rounded-lg border border-neutral-200 bg-white p-4 ${locationLocked ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`}>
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
          <Input
            label="Nama Pelanggan"
            value={customerName}
            placeholder="Pelanggan Umum"
            onChange={(e) => setCustomerName(e.target.value)}
          />
          {!locationLocked && (
            <Select
              label="Jual dari"
              value={location}
              onChange={(e) => setLocation(e.target.value as SalesLocation)}
              options={[
                { value: 'gudang', label: 'Gudang' },
                { value: 'pasar', label: 'Pasar' },
              ]}
            />
          )}
        </div>

        {location === 'pasar' && (
          <div className="rounded-md border border-warning-200 bg-warning-50 px-4 py-2 text-sm text-warning-800">
            Stok akan dikurangi dari <strong>stok pasar</strong>. Pastikan produk sudah dipindah ke pasar.
          </div>
        )}

        <fieldset className="rounded-lg border border-neutral-200 bg-white p-4">
          <legend className="px-1 text-sm font-semibold text-neutral-700">Item Produk</legend>
          <p className="mb-2 text-xs text-neutral-500">
            Stok yang ditampilkan adalah stok {location === 'pasar' ? 'pasar' : 'gudang'}.
            Harga efektif dikonfirmasi backend.
          </p>
          <ul className="flex flex-col gap-3">
            {lines.map((line) => (
              <LineEditor
                key={line.key}
                line={line}
                productOptions={productOptions}
                canFinance={canFinance}
                location={location}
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
            <p className="text-xs text-neutral-500">{validLines.length} produk dipilih</p>
            <p className="text-xs text-neutral-400">Total dikonfirmasi setelah posting</p>
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" disabled={create.isPending} onClick={() => submit(false)}>
            Simpan Draft
          </Button>
          <Button type="button" variant="secondary" disabled={!canManage || create.isPending} onClick={() => submit(true, true)}>
            Simpan &amp; Cetak
          </Button>
          <Button type="submit" disabled={!canManage || create.isPending} loading={create.isPending}>
            Posting Penjualan
          </Button>
        </div>
      </div>
    </form>
  )
}
