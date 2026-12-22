/**
 * Halaman Pindah ke Pasar (super_admin only).
 * Menampilkan stok gudang dan stok pasar produk terpilih secara bersamaan.
 * Setelah submit, stok otomatis diperbarui via React Query invalidation.
 */

import { useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/shared'
import { Button, Input, NumberInput, Select } from '@/components/ui'
import { formatNumberId } from '@/lib'
import { useProducts, useUnits } from '@/hooks/useMaster'
import { useStockRows, useMarketTransfer } from '@/hooks/useInventory'

const UNIT_ABBRS = ['pcs', 'lusin', 'kodi'] as const
type UnitAbbr = typeof UNIT_ABBRS[number]

const UNIT_LABELS: Record<UnitAbbr, string> = {
  pcs:   'Pieces (pcs)',
  lusin: 'Lusin (12 pcs)',
  kodi:  'Kodi (20 pcs)',
}

export function PindahPasarPage() {
  const [productId,  setProductId]  = useState<number | ''>('')
  const [unitAbbr,   setUnitAbbr]   = useState<UnitAbbr>('pcs')
  const [quantity,   setQuantity]   = useState('')
  const [direction,  setDirection]  = useState<'out' | 'return'>('out')
  const [notes,      setNotes]      = useState('')
  const [success,    setSuccess]    = useState<string | null>(null)
  const [error,      setError]      = useState<string | null>(null)

  const productsQuery = useProducts({ pageSize: 200, status: 'active' })
  const unitsQuery    = useUnits()
  const stockQuery    = useStockRows({
    productId: productId === '' ? undefined : productId,
    pageSize: 1,
  })
  const transfer = useMarketTransfer()

  const stock = stockQuery.data?.items[0]

  const resolveUnitId = (): number | null =>
    (unitsQuery.data ?? []).find((u) => u.abbreviation === unitAbbr)?.id ?? null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (productId === '') { setError('Pilih produk terlebih dahulu.'); return }
    const unitId = resolveUnitId()
    if (!unitId) { setError('Satuan tidak ditemukan.'); return }
    const qty = parseFloat(quantity)
    if (!qty || qty <= 0) { setError('Jumlah harus lebih dari nol.'); return }

    transfer.mutate(
      { productId: Number(productId), unitId, quantity: qty, direction, notes: notes.trim() || undefined },
      {
        onSuccess: (res) => {
          setSuccess(
            direction === 'out'
              ? `Stok berhasil dicatat keluar ke pasar. Ref: ${res.referenceNumber}`
              : `Stok berhasil dicatat kembali dari pasar. Ref: ${res.referenceNumber}`,
          )
          setQuantity('')
          setNotes('')
          // stockQuery akan auto-refresh via INVENTORY_KEY invalidation di useMarketTransfer
        },
        onError: (err) => setError(err instanceof Error ? err.message : 'Gagal menyimpan.'),
      },
    )
  }

  const products = productsQuery.data?.items ?? []

  return (
    <div>
      <PageHeader
        title="Pindah ke Pasar"
        description="Catat stok yang keluar ke pasar atau kembali dari pasar, tanpa membuat transaksi penjualan."
      />

      <form onSubmit={handleSubmit} className="max-w-lg flex flex-col gap-5" noValidate>
        {/* Produk */}
        <Select
          label="Produk"
          required
          value={productId === '' ? '' : String(productId)}
          onChange={(e) => { setProductId(e.target.value === '' ? '' : Number(e.target.value)); setSuccess(null) }}
          options={[
            { value: '', label: '— Pilih produk —' },
            ...products.map((p) => ({ value: String(p.id), label: `${p.sku} — ${p.name}` })),
          ]}
        />

        {/* Info stok gudang + pasar */}
        {stock && (
          <div className="grid grid-cols-2 gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm">
            <div>
              <p className="text-xs text-neutral-500">Stok Gudang</p>
              <p className="font-semibold text-neutral-900">
                {formatNumberId(stock.availableStock)} {stock.baseUnit}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Stok Pasar</p>
              <p className="font-semibold text-neutral-900">
                {formatNumberId(stock.marketStock ?? 0)} {stock.baseUnit}
              </p>
            </div>
          </div>
        )}

        {/* Satuan */}
        <Select
          label="Satuan"
          value={unitAbbr}
          onChange={(e) => setUnitAbbr(e.target.value as UnitAbbr)}
          options={UNIT_ABBRS.map((a) => ({ value: a, label: UNIT_LABELS[a] }))}
        />

        {/* Jumlah */}
        <NumberInput
          label={`Jumlah (${unitAbbr})`}
          required
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />

        {/* Jenis */}
        <Select
          label="Jenis Perpindahan"
          value={direction}
          onChange={(e) => setDirection(e.target.value as 'out' | 'return')}
          options={[
            { value: 'out',    label: 'Keluar ke Pasar' },
            { value: 'return', label: 'Kembali dari Pasar' },
          ]}
        />

        {/* Catatan */}
        <Input
          label="Catatan (opsional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="mis. stand pasar malam"
        />

        {error   && <p role="alert"  className="text-sm text-destructive-600">{error}</p>}
        {success && <p role="status" className="text-sm text-success-600">{success}</p>}

        <Button type="submit" loading={transfer.isPending} className="self-start">
          {direction === 'out' ? 'Catat Keluar ke Pasar' : 'Catat Kembali dari Pasar'}
        </Button>
      </form>
    </div>
  )
}
