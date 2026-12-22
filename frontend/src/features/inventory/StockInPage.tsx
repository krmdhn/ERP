/**
 * Halaman Barang Masuk (super_admin).
 * Pilih produk + satuan + jumlah + harga modal (wajib) + supplier (opsional)
 * + 3 harga jual opsional, lalu simpan.
 * Harga saat ini ditampilkan sebagai nilai awal dari data produk.
 */

import { useEffect, useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/shared'
import { Button, Input, Select } from '@/components/ui'
import { formatRupiah } from '@/lib'
import { useProducts, useProduct, useUnits, useSuppliers } from '@/hooks/useMaster'
import { useStockIn } from '@/hooks/useInventory'

// Fixed units: pcs (1), lusin (12), kodi (20)
const UNIT_ABBRS = ['pcs', 'lusin', 'kodi'] as const
type UnitAbbr = typeof UNIT_ABBRS[number]

const UNIT_LABELS: Record<UnitAbbr, string> = {
  pcs:   'Pieces (pcs)',
  lusin: 'Lusin (12 pcs)',
  kodi:  'Kodi (20 pcs)',
}

export function StockInPage() {
  const [productId, setProductId] = useState<number | ''>('')
  const [unitAbbr, setUnitAbbr]   = useState<UnitAbbr>('pcs')
  const [quantity, setQuantity]   = useState('')
  const [costPrice, setCostPrice] = useState('')
  const [supplierId, setSupplierId] = useState<number | ''>('')
  const [notes, setNotes]         = useState('')
  const [pricePcs, setPricePcs]   = useState('')
  const [priceLusin, setPriceLusin] = useState('')
  const [priceKodi, setPriceKodi]   = useState('')
  const [success, setSuccess]     = useState<string | null>(null)
  const [error, setError]         = useState<string | null>(null)

  const productsQuery  = useProducts({ pageSize: 200 })
  const detailQuery    = useProduct(productId !== '' ? productId : null)
  const unitsQuery     = useUnits()
  const suppliersQuery = useSuppliers({ pageSize: 50 })
  const stockIn        = useStockIn()

  // Pre-fill current prices when product changes
  useEffect(() => {
    if (!detailQuery.data) return
    const prices = detailQuery.data.prices
    const allUnits = unitsQuery.data ?? []

    const price = (abbr: string) => {
      const unit = allUnits.find((u) => u.abbreviation === abbr)
      if (!unit) return ''
      const p = prices.find((x) => x.unitId === unit.id && x.priceType === 'sale')
      return p ? String(p.amount) : ''
    }

    setPricePcs(price('pcs'))
    setPriceLusin(price('lusin'))
    setPriceKodi(price('kodi'))
  }, [detailQuery.data, unitsQuery.data])

  const resolveUnitId = (): number | null => {
    const allUnits = unitsQuery.data ?? []
    return allUnits.find((u) => u.abbreviation === unitAbbr)?.id ?? null
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (productId === '') { setError('Pilih produk terlebih dahulu.'); return }
    const unitId = resolveUnitId()
    if (!unitId) { setError('Satuan tidak ditemukan.'); return }
    const qty = parseFloat(quantity)
    if (!qty || qty <= 0) { setError('Jumlah harus lebih dari nol.'); return }
    if (costPrice !== '' && parseFloat(costPrice) < 0.0001) { setError('Harga modal minimal 0.0001 jika diisi.'); return }

    stockIn.mutate(
      {
        productId: Number(productId),
        unitId,
        quantity: qty,
        costPrice: costPrice !== '' ? parseFloat(costPrice) : undefined,
        supplierId: supplierId === '' ? undefined : Number(supplierId),
        notes:      notes.trim() || undefined,
        pricePcs:   pricePcs   !== '' ? parseFloat(pricePcs)   : undefined,
        priceLusin: priceLusin !== '' ? parseFloat(priceLusin) : undefined,
        priceKodi:  priceKodi  !== '' ? parseFloat(priceKodi)  : undefined,
      },
      {
        onSuccess: (res) => {
          setSuccess(`Barang masuk berhasil dicatat. Nomor referensi: ${res.referenceNumber}`)
          setQuantity('')
          setCostPrice('')
          setNotes('')
        },
        onError: (err) =>
          setError(err instanceof Error ? err.message : 'Gagal menyimpan.'),
      },
    )
  }

  const products = productsQuery.data?.items ?? []
  const productOptions = [
    { value: '', label: '— Pilih produk —' },
    ...products.map((p) => ({ value: String(p.id), label: `${p.sku} — ${p.name}` })),
  ]

  const selectedProduct = products.find((p) => p.id === productId)

  return (
    <div>
      <PageHeader
        title="Barang Masuk"
        description="Catat penerimaan barang, harga modal, dan perbarui harga jual sekaligus."
      />

      <form onSubmit={handleSubmit} className="max-w-lg flex flex-col gap-5" noValidate>
        {/* Produk */}
        <Select
          label="Produk"
          required
          value={productId === '' ? '' : String(productId)}
          onChange={(e) => {
            setProductId(e.target.value === '' ? '' : Number(e.target.value))
            setSuccess(null)
          }}
          options={productOptions}
        />

        {selectedProduct && (
          <p className="text-sm text-neutral-500">
            Stok saat ini: <span className="font-medium">{detailQuery.data?.stock ?? '…'} pcs</span>
          </p>
        )}

        {/* Satuan */}
        <Select
          label="Satuan"
          value={unitAbbr}
          onChange={(e) => setUnitAbbr(e.target.value as UnitAbbr)}
          options={UNIT_ABBRS.map((a) => ({ value: a, label: UNIT_LABELS[a] }))}
        />

        {/* Jumlah */}
        <Input
          label={`Jumlah (${unitAbbr})`}
          type="number"
          min="0.001"
          step="1"
          required
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />

        {/* Harga modal */}
        <Input
          label={`Harga Modal per ${unitAbbr} (Rp) (opsional)`}
          type="number"
          min="0.0001"
          step="0.0001"
          value={costPrice}
          onChange={(e) => setCostPrice(e.target.value)}
          placeholder="mis. 2500 — kosongkan jika tidak diubah"
        />

        {/* Supplier */}
        <Select
          label="Supplier (opsional)"
          value={supplierId === '' ? '' : String(supplierId)}
          onChange={(e) => setSupplierId(e.target.value === '' ? '' : Number(e.target.value))}
          options={[
            { value: '', label: '— Tanpa supplier —' },
            ...(suppliersQuery.data?.items ?? []).map((s) => ({
              value: String(s.id),
              label: s.name,
            })),
          ]}
        />

        {/* Harga jual */}
        <fieldset className="rounded-md border border-neutral-200 p-4">
          <legend className="px-1 text-sm font-semibold text-neutral-700">
            Harga Jual (opsional — kosongkan jika tidak diubah)
          </legend>
          <div className="mt-3 flex flex-col gap-3">
            <Input
              label="Harga Satuan / pcs (Rp)"
              type="number"
              min="0"
              value={pricePcs}
              onChange={(e) => setPricePcs(e.target.value)}
              placeholder={pricePcs ? formatRupiah(parseFloat(pricePcs)) : '—'}
            />
            <Input
              label="Harga Lusin (Rp)"
              type="number"
              min="0"
              value={priceLusin}
              onChange={(e) => setPriceLusin(e.target.value)}
              placeholder={priceLusin ? formatRupiah(parseFloat(priceLusin)) : '—'}
            />
            <Input
              label="Harga Kodi (Rp)"
              type="number"
              min="0"
              value={priceKodi}
              onChange={(e) => setPriceKodi(e.target.value)}
              placeholder={priceKodi ? formatRupiah(parseFloat(priceKodi)) : '—'}
            />
          </div>
        </fieldset>

        {/* Catatan */}
        <Input
          label="Catatan (opsional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="mis. dari supplier X"
        />

        {error && <p role="alert" className="text-sm text-destructive-600">{error}</p>}
        {success && <p role="status" className="text-sm text-success-600">{success}</p>}

        <Button type="submit" loading={stockIn.isPending} className="self-start">
          Simpan Barang Masuk
        </Button>
      </form>
    </div>
  )
}
