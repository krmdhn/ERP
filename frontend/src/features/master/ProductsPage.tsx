/**
/**
 * Halaman Produk (PRD 6.3/6.4).
 * Tab di dalam halaman ini menggantikan halaman terpisah untuk
 * Kategori, Satuan, Supplier, dan Pelanggan agar navigasi lebih ringkas.
 *
 * Form produk: satuan dasar selalu pcs. Harga diinput sebagai 3 field
 * (pcs wajib, lusin/kodi opsional). Payload ke API tetap units[]+prices[].
 */

import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Button, ConfirmDialog, Input, NumberInput, Modal, Select, Textarea } from '@/components/ui'
import { formatNumberId, formatRupiah } from '@/lib'
import { getProductService } from '@/services'
import { useAuth } from '@/features'
import {
  useCategories,
  useCustomers,
  useProduct,
  useProducts,
  useSaveCategory,
  useSaveCustomer,
  useSaveProduct,
  useSaveSupplier,
  useSaveUnit,
  useSetProductStatus,
  useDeleteProduct,
  useSuppliers,
  useUnits,
} from '@/hooks/useMaster'
import type {
  Category,
  Customer,
  ProductInput,
  ProductListRow,
  ProductStatus,
  Supplier,
  Unit,
} from '@/types'

/* =========================================================== types ======= */

type ProductForm = {
  sku: string
  name: string
  categoryId: number | ''
  minimumStock: string
  description: string
  status: ProductStatus
  pricePcs: string
  priceLusin: string
  priceKodi: string
  costPrice: string
  costPriceLusin: string
  costPriceKodi: string
}

const EMPTY_PRODUCT: ProductForm = {
  sku: '', name: '', categoryId: '',
  minimumStock: '0', description: '', status: 'active',
  pricePcs: '', priceLusin: '', priceKodi: '',
  costPrice: '', costPriceLusin: '', costPriceKodi: '',
}

type Tab = 'products' | 'categories' | 'units' | 'contacts'

/* =========================================================== tab bar ===== */

function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'products', label: 'Produk' },
    { key: 'categories', label: 'Kategori' },
    { key: 'units', label: 'Satuan' },
    { key: 'contacts', label: 'Supplier & Pelanggan' },
  ]
  return (
    <div className="mb-4 flex flex-wrap gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-1">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={`ui-btn rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            active === t.key
              ? 'bg-white text-primary-700 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

/* =========================================================== categories == */

function CategoriesTab() {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const query = useCategories({ search, page, pageSize: 10 })
  const save = useSaveCategory()
  const canManage = hasPermission('categories.manage')

  const openForm = (c: Category | null) => {
    setEditing(c); setName(c?.name ?? ''); setDescription(c?.description ?? ''); setErr(null); setOpen(true)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setErr('Nama wajib diisi.'); return }
    save.mutate(
      { id: editing?.id, input: { name, description } },
      { onSuccess: () => setOpen(false), onError: (e2) => setErr(e2 instanceof Error ? e2.message : 'Gagal.') },
    )
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="w-full max-w-xs">
          <Input label="Cari" placeholder="Nama kategori" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        {canManage && <Button onClick={() => openForm(null)}>Tambah Kategori</Button>}
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white">
        {query.isPending ? <p className="p-4 text-sm text-neutral-500">Memuat…</p> :
         query.isError ? <p className="p-4 text-sm text-destructive-600">Gagal memuat.</p> :
         query.data && query.data.items.length > 0 ? (
          <ul className="divide-y divide-neutral-100">
            {query.data.items.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-neutral-900">{c.name}</p>
                  {c.description && <p className="text-xs text-neutral-500">{c.description}</p>}
                </div>
                {canManage && <Button size="sm" variant="secondary" onClick={() => openForm(c)}>Ubah</Button>}
              </li>
            ))}
          </ul>
         ) : <p className="p-8 text-center text-sm text-neutral-500">Belum ada kategori.</p>}
      </div>
      {query.data && <Pagination page={query.data.page} pageSize={query.data.pageSize} total={query.data.total} onPageChange={setPage} />}
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Ubah Kategori' : 'Tambah Kategori'}
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button><Button type="submit" form="cat-form" loading={save.isPending}>Simpan</Button></>}>
        <form id="cat-form" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Input label="Nama" required value={name} onChange={(e) => setName(e.target.value)} />
          <Textarea label="Deskripsi" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          {err && <p role="alert" className="text-sm text-destructive-600">{err}</p>}
        </form>
      </Modal>
    </div>
  )
}

/* =========================================================== units ======= */

function UnitsTab() {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Unit | null>(null)
  const [name, setName] = useState('')
  const [abbr, setAbbr] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const query = useUnits({ search })
  const save = useSaveUnit()
  const canManage = hasPermission('units.manage')

  const openForm = (u: Unit | null) => {
    setEditing(u); setName(u?.name ?? ''); setAbbr(u?.abbreviation ?? ''); setErr(null); setOpen(true)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !abbr.trim()) { setErr('Nama dan singkatan wajib diisi.'); return }
    save.mutate(
      { id: editing?.id, input: { name, abbreviation: abbr } },
      { onSuccess: () => setOpen(false), onError: (e2) => setErr(e2 instanceof Error ? e2.message : 'Gagal.') },
    )
  }

  const units = query.data ?? []

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="w-full max-w-xs">
          <Input label="Cari" placeholder="Nama atau singkatan" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {canManage && <Button onClick={() => openForm(null)}>Tambah Satuan</Button>}
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white">
        {query.isPending ? <p className="p-4 text-sm text-neutral-500">Memuat…</p> :
         units.length > 0 ? (
          <ul className="divide-y divide-neutral-100">
            {units.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-neutral-900">{u.name}</p>
                  <p className="text-xs text-neutral-500">Singkatan: {u.abbreviation}</p>
                </div>
                {canManage && <Button size="sm" variant="secondary" onClick={() => openForm(u)}>Ubah</Button>}
              </li>
            ))}
          </ul>
         ) : <p className="p-8 text-center text-sm text-neutral-500">Belum ada satuan.</p>}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Ubah Satuan' : 'Tambah Satuan'}
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button><Button type="submit" form="unit-form" loading={save.isPending}>Simpan</Button></>}>
        <form id="unit-form" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Input label="Nama Satuan" required placeholder="mis. Pieces" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Singkatan" required placeholder="mis. pcs" value={abbr} onChange={(e) => setAbbr(e.target.value)} />
          {err && <p role="alert" className="text-sm text-destructive-600">{err}</p>}
        </form>
      </Modal>
    </div>
  )
}

/* =========================================================== contacts ===== */

type ContactKind = 'supplier' | 'customer'

function ContactsTab() {
  const { hasPermission } = useAuth()
  const [kind, setKind] = useState<ContactKind>('supplier')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  /* supplier form */
  const [editSup, setEditSup] = useState<Supplier | null>(null)
  const [supForm, setSupForm] = useState({ name: '', contactPerson: '', phone: '', address: '', status: 'active' as 'active' | 'inactive' })
  const suppliersQuery = useSuppliers({ search, page, pageSize: 10 })
  const saveSup = useSaveSupplier()

  /* customer form */
  const [editCus, setEditCus] = useState<Customer | null>(null)
  const [cusForm, setCusForm] = useState({ name: '', phone: '', address: '', status: 'active' as 'active' | 'inactive' })
  const customersQuery = useCustomers({ search, page, pageSize: 10 })
  const saveCus = useSaveCustomer()

  const canManageSup = hasPermission('suppliers.manage')
  const canManageCus = hasPermission('customers.manage')

  const openSupForm = (s: Supplier | null) => {
    setEditSup(s)
    setSupForm({ name: s?.name ?? '', contactPerson: s?.contactPerson ?? '', phone: s?.phone ?? '', address: s?.address ?? '', status: s?.status ?? 'active' })
    setErr(null); setOpen(true)
  }

  const openCusForm = (c: Customer | null) => {
    setEditCus(c)
    setCusForm({ name: c?.name ?? '', phone: c?.phone ?? '', address: c?.address ?? '', status: c?.status ?? 'active' })
    setErr(null); setOpen(true)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (kind === 'supplier') {
      if (!supForm.name.trim()) { setErr('Nama supplier wajib diisi.'); return }
      saveSup.mutate(
        { id: editSup?.id, input: { name: supForm.name, contactPerson: supForm.contactPerson, phone: supForm.phone, address: supForm.address, status: supForm.status } },
        { onSuccess: () => setOpen(false), onError: (e2) => setErr(e2 instanceof Error ? e2.message : 'Gagal.') },
      )
    } else {
      if (!cusForm.name.trim()) { setErr('Nama pelanggan wajib diisi.'); return }
      saveCus.mutate(
        { id: editCus?.id, input: { name: cusForm.name, phone: cusForm.phone, address: cusForm.address, status: cusForm.status } },
        { onSuccess: () => setOpen(false), onError: (e2) => setErr(e2 instanceof Error ? e2.message : 'Gagal.') },
      )
    }
  }

  const isSaving = saveSup.isPending || saveCus.isPending

  return (
    <div>
      {/* sub-toggle: Supplier / Pelanggan */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="flex gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-1">
          {(['supplier', 'customer'] as ContactKind[]).map((k) => (
            <button key={k} type="button" onClick={() => { setKind(k); setSearch(''); setPage(1) }}
              className={`ui-btn rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${kind === k ? 'bg-white text-primary-700 shadow-sm' : 'text-neutral-500 hover:text-neutral-800'}`}>
              {k === 'supplier' ? 'Supplier' : 'Pelanggan'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-56">
            <Input label="Cari" placeholder={kind === 'supplier' ? 'Nama / telepon supplier' : 'Nama / telepon pelanggan'}
              value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
          </div>
          {kind === 'supplier' && canManageSup && <Button onClick={() => openSupForm(null)}>Tambah Supplier</Button>}
          {kind === 'customer' && canManageCus && <Button onClick={() => openCusForm(null)}>Tambah Pelanggan</Button>}
        </div>
      </div>

      {kind === 'supplier' ? (
        <div className="rounded-lg border border-neutral-200 bg-white">
          {suppliersQuery.isPending ? <p className="p-4 text-sm text-neutral-500">Memuat…</p> :
           suppliersQuery.data && suppliersQuery.data.items.length > 0 ? (
            <ul className="divide-y divide-neutral-100">
              {suppliersQuery.data.items.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-neutral-900">{s.name}</p>
                    <p className="text-xs text-neutral-500">{s.contactPerson ?? ''} {s.phone ? `· ${s.phone}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.status === 'active' ? 'success' : undefined}>{s.status === 'active' ? 'Aktif' : 'Nonaktif'}</Badge>
                    {canManageSup && <Button size="sm" variant="secondary" onClick={() => openSupForm(s)}>Ubah</Button>}
                  </div>
                </li>
              ))}
            </ul>
           ) : <p className="p-8 text-center text-sm text-neutral-500">Belum ada supplier.</p>}
          {suppliersQuery.data && <Pagination page={suppliersQuery.data.page} pageSize={suppliersQuery.data.pageSize} total={suppliersQuery.data.total} onPageChange={setPage} />}
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-200 bg-white">
          {customersQuery.isPending ? <p className="p-4 text-sm text-neutral-500">Memuat…</p> :
           customersQuery.data && customersQuery.data.items.length > 0 ? (
            <ul className="divide-y divide-neutral-100">
              {customersQuery.data.items.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-neutral-900">{c.name}</p>
                    {c.phone && <p className="text-xs text-neutral-500">{c.phone}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={c.status === 'active' ? 'success' : undefined}>{c.status === 'active' ? 'Aktif' : 'Nonaktif'}</Badge>
                    {canManageCus && <Button size="sm" variant="secondary" onClick={() => openCusForm(c)}>Ubah</Button>}
                  </div>
                </li>
              ))}
            </ul>
           ) : <p className="p-8 text-center text-sm text-neutral-500">Belum ada pelanggan.</p>}
          {customersQuery.data && <Pagination page={customersQuery.data.page} pageSize={customersQuery.data.pageSize} total={customersQuery.data.total} onPageChange={setPage} />}
        </div>
      )}

      {/* modal form supplier / customer */}
      <Modal open={open} onClose={() => setOpen(false)} size="lg"
        title={kind === 'supplier' ? (editSup ? 'Ubah Supplier' : 'Tambah Supplier') : (editCus ? 'Ubah Pelanggan' : 'Tambah Pelanggan')}
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button><Button type="submit" form="contact-form" loading={isSaving}>Simpan</Button></>}>
        <form id="contact-form" onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
          {kind === 'supplier' ? (
            <>
              <Input label="Nama Supplier" required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} />
              <Input label="Kontak Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} />
              <Input label="Telepon" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} />
              <Select label="Status" value={supForm.status} onChange={(e) => setSupForm({ ...supForm, status: e.target.value as 'active' | 'inactive' })}
                options={[{ value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]} />
              <div className="sm:col-span-2"><Textarea label="Alamat" rows={2} value={supForm.address} onChange={(e) => setSupForm({ ...supForm, address: e.target.value })} /></div>
            </>
          ) : (
            <>
              <Input label="Nama Pelanggan" required value={cusForm.name} onChange={(e) => setCusForm({ ...cusForm, name: e.target.value })} />
              <Input label="Telepon" value={cusForm.phone} onChange={(e) => setCusForm({ ...cusForm, phone: e.target.value })} />
              <Select label="Status" value={cusForm.status} onChange={(e) => setCusForm({ ...cusForm, status: e.target.value as 'active' | 'inactive' })}
                options={[{ value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]} />
              <div className="sm:col-span-2"><Textarea label="Alamat" rows={2} value={cusForm.address} onChange={(e) => setCusForm({ ...cusForm, address: e.target.value })} /></div>
            </>
          )}
          {err && <p role="alert" className="text-sm text-destructive-600 sm:col-span-2">{err}</p>}
        </form>
      </Modal>
    </div>
  )
}

/* =========================================================== products tab = */


function ProductsTab({ location }: { location?: 'pasar' }) {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [status, setStatus] = useState<ProductStatus | ''>('')
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<ProductForm>(EMPTY_PRODUCT)
  const [formError, setFormError] = useState<string | null>(null)

  const [detailId, setDetailId] = useState<number | null>(null)
  const [confirmToggle, setConfirmToggle] = useState<ProductListRow | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<ProductListRow | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const productsQuery = useProducts({ search, categoryId: categoryId || undefined, status: status || undefined, page, pageSize: 10, location })
  const categoriesQuery = useCategories({ pageSize: 50 })
  const unitsQuery = useUnits()
  const detailQuery = useProduct(detailId)
  const save = useSaveProduct()
  const setStatusMutation = useSetProductStatus()
  const deleteProduct = useDeleteProduct()

  const canManage = hasPermission('products.manage') && location !== 'pasar'
  const canFinance = hasPermission('finance.view')
  const units = useMemo(() => unitsQuery.data ?? [], [unitsQuery.data])
  const categories = categoriesQuery.data?.items ?? []

  // Find pcs unit id
  const pcsUnit = units.find((u) => u.abbreviation === 'pcs')
  const lusinUnit = units.find((u) => u.abbreviation === 'lusin')
  const kodiUnit = units.find((u) => u.abbreviation === 'kodi')

  const openCreate = () => { setEditingId(null); setForm(EMPTY_PRODUCT); setFormError(null); setFormOpen(true) }

  const openEdit = useCallback(async (row: ProductListRow) => {
    try {
      const d = await getProductService().get(row.id)
      if (!d) return

      const priceFor = (unitAbbr2: string) => {
        const u = units.find((x) => x.abbreviation === unitAbbr2)
        if (!u) return ''
        const p = d.prices.find((x) => x.unitId === u.id && x.priceType === 'sale')
        return p ? String(p.amount) : ''
      }

      setEditingId(row.id)
      setForm({
        sku: d.product.sku, name: d.product.name, categoryId: d.product.categoryId,
        minimumStock: String(d.product.minimumStock),
        description: d.product.description ?? '', status: d.product.status,
        pricePcs:   priceFor('pcs'),
        priceLusin: priceFor('lusin'),
        priceKodi:  priceFor('kodi'),
        costPrice:      d.product.costPrice ? String(d.product.costPrice) : '',
        costPriceLusin: d.product.costPrice ? String(d.product.costPrice * 12) : '',
        costPriceKodi:  d.product.costPrice ? String(d.product.costPrice * 20) : '',
      })
      setFormError(null)
      setFormOpen(true)
    } catch {
      setFormError('Gagal mengambil data produk. Coba lagi.')
    }
  }, [units])

  const validateForm = (): string | null => {
    if (!form.sku.trim()) return 'SKU wajib diisi.'
    if (!form.name.trim()) return 'Nama produk wajib diisi.'
    if (form.categoryId === '') return 'Kategori wajib dipilih.'
    if (!pcsUnit) return 'Satuan pcs tidak ditemukan. Jalankan seeder CoreDataSeeder terlebih dahulu.'
    if (!form.pricePcs.trim() || Number(form.pricePcs) < 0) return 'Harga satuan (pcs) wajib diisi dan tidak boleh negatif.'
    if (form.priceLusin !== '' && Number(form.priceLusin) < 0) return 'Harga lusin tidak boleh negatif.'
    if (form.priceKodi !== '' && Number(form.priceKodi) < 0) return 'Harga kodi tidak boleh negatif.'
    if (Number(form.minimumStock) < 0) return 'Stok minimum tidak boleh negatif.'
    if (canFinance && form.costPrice !== '' && Number(form.costPrice) < 0.0001) return 'Harga modal harus lebih dari 0 jika diisi.'
    return null
  }

  /**
   * Build units[] + prices[] payload from fixed 3-unit model.
   * Only sends price rows for units that have a value.
   */
  const buildPayload = (): ProductInput => {
    const unitRows: ProductInput['units'] = []
    const priceRows: ProductInput['prices'] = []

    if (pcsUnit) {
      unitRows.push({ unitId: pcsUnit.id, conversionFactor: 1 })
      if (form.pricePcs !== '') priceRows.push({ unitId: pcsUnit.id, priceType: 'sale', amount: Number(form.pricePcs) })
    }
    if (lusinUnit) {
      unitRows.push({ unitId: lusinUnit.id, conversionFactor: 12 })
      if (form.priceLusin !== '') priceRows.push({ unitId: lusinUnit.id, priceType: 'sale', amount: Number(form.priceLusin) })
    }
    if (kodiUnit) {
      unitRows.push({ unitId: kodiUnit.id, conversionFactor: 20 })
      if (form.priceKodi !== '') priceRows.push({ unitId: kodiUnit.id, priceType: 'sale', amount: Number(form.priceKodi) })
    }

    return {
      sku: form.sku, name: form.name, categoryId: Number(form.categoryId),
      baseUnitId: pcsUnit?.id ?? 1, minimumStock: Number(form.minimumStock),
      description: form.description, status: form.status,
      units: unitRows, prices: priceRows,
      costPrice: form.costPrice !== '' ? Number(form.costPrice) : undefined,
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const err = validateForm()
    if (err) { setFormError(err); return }
    save.mutate(
      { id: editingId ?? undefined, input: buildPayload() },
      { onSuccess: () => setFormOpen(false), onError: (e2) => setFormError(e2 instanceof Error ? e2.message : 'Gagal.') },
    )
  }

  const columns = useMemo<Array<DataTableColumn<ProductListRow>>>(
    () => [
      { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
      { key: 'name', header: 'Nama Produk', render: (r) => <span className="font-medium text-neutral-900">{r.name}</span> },
      { key: 'category', header: 'Kategori', render: (r) => r.categoryName, hideOnMobile: true },
      { key: 'unit', header: 'Satuan', render: (r) => r.baseUnit, hideOnMobile: true },
      { key: 'stock', header: location === 'pasar' ? 'Stok Pasar' : 'Stok', align: 'right', render: (r) => formatNumberId(r.availableStock) },
      { key: 'price', header: 'Harga Jual', align: 'right', render: (r) => r.defaultSellingPrice !== null ? formatRupiah(r.defaultSellingPrice) : '—', hideOnMobile: true },
      { key: 'min', header: 'Min. Stok', align: 'right', render: (r) => formatNumberId(r.minimumStock), hideOnMobile: true },
      { key: 'status', header: 'Status', render: (r) => <Badge variant={r.status === 'active' ? 'success' : 'neutral'}>{r.status === 'active' ? 'Aktif' : 'Nonaktif'}</Badge> },
      {
        key: 'actions', header: 'Aksi', align: 'right',
        render: (r) => (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => setDetailId(r.id)}>Detail</Button>
            {canManage && <>
              <Button size="sm" variant="secondary" onClick={() => void openEdit(r)}>Ubah</Button>
              <Button size="sm" variant={r.status === 'active' ? 'destructive' : 'secondary'} onClick={() => setConfirmToggle(r)}>
                {r.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => { setConfirmDelete(r); setDeleteError(null) }}>
                Hapus
              </Button>
            </>}
          </div>
        ),
      },
    ],
    [canManage, location, openEdit],
  )

  return (
    <div>
      {/* filter bar */}
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <div className="w-full max-w-xs">
          <Input label="Cari" placeholder="Nama produk atau SKU" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <div className="w-48">
          <Select label="Kategori" value={categoryId === '' ? '' : String(categoryId)}
            onChange={(e) => { setCategoryId(e.target.value === '' ? '' : Number(e.target.value)); setPage(1) }}
            options={[{ value: '', label: 'Semua' }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))]} />
        </div>
        <div className="w-40">
          <Select label="Status" value={status}
            onChange={(e) => { setStatus(e.target.value === '' ? '' : (e.target.value as ProductStatus)); setPage(1) }}
            options={[{ value: '', label: 'Semua' }, { value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]} />
        </div>
        {canManage && <Button onClick={openCreate}>Tambah Produk</Button>}
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable columns={columns} rows={productsQuery.data?.items} getRowKey={(r) => r.id}
          loading={productsQuery.isPending} error={productsQuery.isError ? productsQuery.error : undefined}
          onRetry={() => void productsQuery.refetch()} emptyTitle="Belum ada produk" />
      </div>
      {productsQuery.data && <Pagination page={productsQuery.data.page} pageSize={productsQuery.data.pageSize} total={productsQuery.data.total} onPageChange={setPage} />}

      {/* detail modal */}
      <Modal open={detailId !== null && !formOpen} onClose={() => setDetailId(null)} title={detailQuery.data?.product.name ?? 'Detail Produk'} size="lg">
        {detailQuery.isPending ? <p className="text-sm text-neutral-500">Memuat…</p> :
         detailQuery.data ? (
          <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <p><span className="text-neutral-500">SKU:</span> {detailQuery.data.product.sku}</p>
              <p><span className="text-neutral-500">Stok:</span> {formatNumberId(detailQuery.data.stock)}</p>
              <p><span className="text-neutral-500">Min. stok:</span> {formatNumberId(detailQuery.data.product.minimumStock)}</p>
              <p><span className="text-neutral-500">Status:</span> {detailQuery.data.product.status === 'active' ? 'Aktif' : 'Nonaktif'}</p>
              {detailQuery.data.product.description && <p className="col-span-2"><span className="text-neutral-500">Deskripsi:</span> {detailQuery.data.product.description}</p>}
            </div>
            <div>
              <h3 className="mb-1.5 font-semibold">Konversi Satuan</h3>
              <ul className="divide-y divide-neutral-100 rounded-md border border-neutral-200">
                {detailQuery.data.units.map((u) => {
                  const unit = units.find((x) => x.id === u.unitId)
                  return (
                    <li key={u.id} className="flex justify-between px-3 py-1.5">
                      <span>{unit?.name ?? '?'}</span>
                      <span className="text-neutral-500">1 {unit?.abbreviation} = {formatNumberId(u.conversionFactor)} satuan dasar</span>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div>
              <h3 className="mb-1.5 font-semibold">Harga</h3>
              {canFinance ? (
                /* Tabel gabungan: Satuan | Harga Modal | Harga Jual */
                <table className="w-full text-sm rounded-md border border-neutral-200 overflow-hidden">
                  <thead className="bg-neutral-50 text-xs text-neutral-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Satuan</th>
                      <th className="px-3 py-2 text-right font-medium">Harga Modal</th>
                      <th className="px-3 py-2 text-right font-medium">Harga Jual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {[
                      { abbr: 'pcs',   factor: 1  },
                      { abbr: 'lusin', factor: 12 },
                      { abbr: 'kodi',  factor: 20 },
                    ].map(({ abbr, factor }) => {
                      const unit      = units.find((u) => u.abbreviation === abbr)
                      const sellPrice = unit
                        ? detailQuery.data.prices.find((p) => p.unitId === unit.id && p.priceType === 'sale')?.amount
                        : undefined
                      const cp        = detailQuery.data.product.costPrice
                      return (
                        <tr key={abbr} className="hover:bg-neutral-50">
                          <td className="px-3 py-2 capitalize">{abbr}</td>
                          <td className="px-3 py-2 text-right font-medium">
                            {cp
                              ? <span className="text-amber-700">{formatRupiah(cp * factor)}</span>
                              : <span className="text-neutral-400 italic text-xs">Belum diisi</span>
                            }
                          </td>
                          <td className="px-3 py-2 text-right font-medium">
                            {sellPrice !== undefined ? formatRupiah(sellPrice) : <span className="text-neutral-400">—</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              ) : (
                /* Non-finance: hanya harga jual */
                <ul className="divide-y divide-neutral-100 rounded-md border border-neutral-200">
                  {detailQuery.data.prices.map((p) => {
                    const unit = units.find((x) => x.id === p.unitId)
                    return (
                      <li key={p.id} className="flex justify-between px-3 py-1.5">
                        <span>{p.priceType === 'purchase' ? 'Beli' : 'Jual'} — {unit?.name ?? '?'}</span>
                        <span className="font-medium">{formatRupiah(p.amount)}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
         ) : null}
      </Modal>

      {/* product form modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? 'Ubah Produk' : 'Tambah Produk'} size="lg"
        footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Batal</Button><Button type="submit" form="product-form" loading={save.isPending}>Simpan</Button></>}>
        <form id="product-form" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="SKU" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            <Input label="Nama Produk" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Select label="Kategori" required value={form.categoryId === '' ? '' : String(form.categoryId)}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value === '' ? '' : Number(e.target.value) })}
              options={categories.map((c) => ({ value: String(c.id), label: c.name }))} />
            <NumberInput label="Stok Minimum" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} />
            <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
              options={[{ value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]} />
          </div>
          <Textarea label="Deskripsi" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

          {/* Harga modal — hanya untuk finance.view */}
          {canFinance && (
            <fieldset className="rounded-md border border-amber-100 bg-amber-50 p-3">
              <legend className="px-1 text-sm font-semibold text-amber-800">Harga Modal</legend>
              <p className="mb-3 text-xs text-amber-700">
                Masukkan harga modal per satuan. Setiap kolom diisi manual.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <NumberInput
                  label="Modal per pcs (Rp)"
                  value={form.costPrice}
                  onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                  placeholder="mis. 2500"
                />
                <NumberInput
                  label="Modal per lusin (Rp)"
                  value={form.costPriceLusin}
                  onChange={(e) => setForm({ ...form, costPriceLusin: e.target.value })}
                  placeholder="mis. 30000"
                />
                <NumberInput
                  label="Modal per kodi (Rp)"
                  value={form.costPriceKodi}
                  onChange={(e) => setForm({ ...form, costPriceKodi: e.target.value })}
                  placeholder="mis. 50000"
                />
              </div>
            </fieldset>
          )}

          {/* Harga jual — 3 satuan tetap */}
          <fieldset className="rounded-md border border-neutral-200 p-3">
            <legend className="px-1 text-sm font-semibold text-neutral-700">Harga Jual</legend>
            <p className="mb-3 text-xs text-neutral-500">
              Satuan dasar: <strong>pcs</strong>. Lusin = 12 pcs, Kodi = 20 pcs.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <NumberInput label="Harga Satuan / pcs (Rp)" required value={form.pricePcs}
                onChange={(e) => setForm({ ...form, pricePcs: e.target.value })}
                placeholder="mis. 5000" />
              <NumberInput label="Harga Lusin (Rp)" value={form.priceLusin}
                onChange={(e) => setForm({ ...form, priceLusin: e.target.value })}
                placeholder="opsional" />
              <NumberInput label="Harga Kodi (Rp)" value={form.priceKodi}
                onChange={(e) => setForm({ ...form, priceKodi: e.target.value })}
                placeholder="opsional" />
            </div>
          </fieldset>

          {formError && <p role="alert" className="text-sm text-destructive-600">{formError}</p>}
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmToggle !== null}
        title={confirmToggle?.status === 'active' ? 'Nonaktifkan Produk' : 'Aktifkan Produk'}
        message={`Ubah status produk ${confirmToggle?.name ?? ''}?`}
        destructive={confirmToggle?.status === 'active'}
        loading={setStatusMutation.isPending}
        onCancel={() => setConfirmToggle(null)}
        onConfirm={() => {
          if (!confirmToggle) return
          setStatusMutation.mutate(
            { id: confirmToggle.id, status: confirmToggle.status === 'active' ? 'inactive' : 'active' },
            { onSettled: () => setConfirmToggle(null) },
          )
        }}
      />

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Hapus Produk"
        message={`Hapus produk ${confirmDelete?.name ?? ''} beserta harga, satuan, dan saldo stoknya? Tindakan tidak bisa dibatalkan.`}
        destructive
        loading={deleteProduct.isPending}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return
          deleteProduct.mutate(confirmDelete.id, {
            onSuccess: () => { setConfirmDelete(null); setDeleteError(null) },
            onError: (e) => {
              setConfirmDelete(null)
              setDeleteError(e instanceof Error ? e.message : 'Gagal menghapus produk.')
            },
          })
        }}
      />

      {deleteError ? (
        <p role="alert" className="mt-3 rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
          {deleteError}
        </p>
      ) : null}
    </div>
  )
}

/* =========================================================== page root ==== */

export function ProductsPage({ location }: { location?: 'pasar' }) {
  const [tab, setTab] = useState<Tab>('products')
  const isPasar = location === 'pasar'

  return (
    <div>
      <PageHeader
        title={isPasar ? 'Produk Pasar' : 'Master Data'}
        description={isPasar
          ? 'Daftar produk beserta stok yang sedang di pasar.'
          : 'Kelola produk, kategori, satuan, supplier, dan pelanggan dalam satu tempat.'}
      />
      {!isPasar && <TabBar active={tab} onChange={setTab} />}
      {(isPasar || tab === 'products')  && <ProductsTab location={location} />}
      {!isPasar && tab === 'categories' && <CategoriesTab />}
      {!isPasar && tab === 'units'      && <UnitsTab />}
      {!isPasar && tab === 'contacts'   && <ContactsTab />}
    </div>
  )
}
