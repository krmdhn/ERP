/**
 * Halaman Produk (PRD 6.3/6.4).
 * Tab di dalam halaman ini menggantikan halaman terpisah untuk
 * Kategori, Satuan, Supplier, dan Pelanggan agar navigasi lebih ringkas.
 */

import { useMemo, useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Button, ConfirmDialog, Input, Modal, Select, Textarea } from '@/components/ui'
import { formatNumberId, formatRupiah } from '@/lib'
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

type UnitRow = { unitId: number; conversionFactor: number }
type PriceRow = { unitId: number; priceType: 'purchase' | 'sale'; amount: number }

type ProductForm = {
  sku: string
  name: string
  categoryId: number | ''
  baseUnitId: number | ''
  minimumStock: string
  description: string
  status: ProductStatus
  units: UnitRow[]
  prices: PriceRow[]
}

const EMPTY_PRODUCT: ProductForm = {
  sku: '', name: '', categoryId: '', baseUnitId: '',
  minimumStock: '0', description: '', status: 'active', units: [], prices: [],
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
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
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
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${kind === k ? 'bg-white text-primary-700 shadow-sm' : 'text-neutral-500 hover:text-neutral-800'}`}>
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

function unitOptions(units: Unit[]) {
  return units.map((u) => ({ value: String(u.id), label: `${u.name} (${u.abbreviation})` }))
}

function ProductsTab() {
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

  const productsQuery = useProducts({ search, categoryId: categoryId || undefined, status: status || undefined, page, pageSize: 10 })
  const categoriesQuery = useCategories({ pageSize: 50 })
  const unitsQuery = useUnits()
  const detailQuery = useProduct(detailId)
  const save = useSaveProduct()
  const setStatusMutation = useSetProductStatus()

  const canManage = hasPermission('products.manage')
  const units = unitsQuery.data ?? []
  const categories = categoriesQuery.data?.items ?? []

  const openCreate = () => { setEditingId(null); setForm(EMPTY_PRODUCT); setFormError(null); setFormOpen(true) }

  const openEdit = async (row: ProductListRow) => {
    setDetailId(row.id)
    const detail = await detailQuery.refetch()
    setDetailId(null)
    const d = detail.data
    if (!d) return
    setEditingId(row.id)
    setForm({
      sku: d.product.sku, name: d.product.name, categoryId: d.product.categoryId,
      baseUnitId: d.product.baseUnitId, minimumStock: String(d.product.minimumStock),
      description: d.product.description ?? '', status: d.product.status,
      units: d.units.map((u) => ({ unitId: u.unitId, conversionFactor: u.conversionFactor })),
      prices: d.prices.map((p) => ({ unitId: p.unitId, priceType: p.priceType, amount: p.amount })),
    })
    setFormError(null)
    setFormOpen(true)
  }

  const validateForm = (): string | null => {
    if (!form.sku.trim()) return 'SKU wajib diisi.'
    if (!form.name.trim()) return 'Nama produk wajib diisi.'
    if (form.categoryId === '') return 'Kategori wajib dipilih.'
    if (form.baseUnitId === '') return 'Satuan dasar wajib dipilih.'
    const base = form.units.find((u) => u.unitId === form.baseUnitId)
    if (!base) return 'Satuan dasar harus terdaftar pada konversi satuan.'
    if (base.conversionFactor !== 1) return 'Faktor konversi satuan dasar harus 1.'
    if (form.units.some((u) => u.conversionFactor <= 0)) return 'Faktor konversi harus lebih dari nol.'
    if (Number(form.minimumStock) < 0) return 'Stok minimum tidak boleh negatif.'
    if (form.prices.some((p) => p.amount < 0)) return 'Harga tidak boleh negatif.'
    return null
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const err = validateForm()
    if (err) { setFormError(err); return }
    const input: ProductInput = {
      sku: form.sku, name: form.name, categoryId: Number(form.categoryId),
      baseUnitId: Number(form.baseUnitId), minimumStock: Number(form.minimumStock),
      description: form.description, status: form.status, units: form.units, prices: form.prices,
    }
    save.mutate(
      { id: editingId ?? undefined, input },
      { onSuccess: () => setFormOpen(false), onError: (e2) => setFormError(e2 instanceof Error ? e2.message : 'Gagal.') },
    )
  }

  const columns = useMemo<Array<DataTableColumn<ProductListRow>>>(
    () => [
      { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
      { key: 'name', header: 'Nama Produk', render: (r) => <span className="font-medium text-neutral-900">{r.name}</span> },
      { key: 'category', header: 'Kategori', render: (r) => r.categoryName, hideOnMobile: true },
      { key: 'unit', header: 'Satuan', render: (r) => r.baseUnit, hideOnMobile: true },
      { key: 'stock', header: 'Stok', align: 'right', render: (r) => formatNumberId(r.availableStock) },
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
            </>}
          </div>
        ),
      },
    ],
    [canManage],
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
            <Select label="Satuan Dasar" required value={form.baseUnitId === '' ? '' : String(form.baseUnitId)}
              onChange={(e) => {
                const id = e.target.value === '' ? '' : Number(e.target.value)
                setForm((prev) => {
                  const others = prev.units.filter((u) => u.unitId !== prev.baseUnitId && u.unitId !== id)
                  if (id === '') return { ...prev, baseUnitId: id, units: others }
                  return { ...prev, baseUnitId: id, units: [{ unitId: Number(id), conversionFactor: 1 }, ...others] }
                })
              }}
              options={unitOptions(units)} />
            <Input label="Stok Minimum" type="number" min="0" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} />
            <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
              options={[{ value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]} />
          </div>
          <Textarea label="Deskripsi" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

          {/* unit conversions */}
          <fieldset className="rounded-md border border-neutral-200 p-3">
            <legend className="px-1 text-sm font-semibold text-neutral-700">Konversi Satuan</legend>
            <p className="mb-2 text-xs text-neutral-500">Satuan dasar otomatis memiliki faktor 1.</p>
            <ul className="flex flex-col gap-2">
              {form.units.map((u, i) => {
                const isBase = u.unitId === form.baseUnitId
                return (
                  <li key={`${u.unitId}-${i}`} className="flex items-end gap-2">
                    <div className="w-48">
                      <Select label="Satuan" value={String(u.unitId)} disabled={isBase}
                        onChange={(e) => setForm({ ...form, units: form.units.map((x, j) => j === i ? { ...x, unitId: Number(e.target.value) } : x) })}
                        options={unitOptions(units)} />
                    </div>
                    <div className="w-32">
                      <Input label="Faktor" type="number" min="1" step="1" disabled={isBase} value={String(u.conversionFactor)}
                        onChange={(e) => setForm({ ...form, units: form.units.map((x, j) => j === i ? { ...x, conversionFactor: Number(e.target.value) } : x) })} />
                    </div>
                    {!isBase ? (
                      <Button type="button" variant="secondary" size="sm" icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => setForm({ ...form, units: form.units.filter((_, j) => j !== i) })}>Hapus</Button>
                    ) : <Badge variant="info">Satuan dasar</Badge>}
                  </li>
                )
              })}
            </ul>
            <Button type="button" variant="secondary" size="sm" className="mt-2"
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => setForm({ ...form, units: [...form.units, { unitId: units[0]?.id ?? 1, conversionFactor: 1 }] })}>
              Tambah Satuan
            </Button>
          </fieldset>

          {/* prices */}
          <fieldset className="rounded-md border border-neutral-200 p-3">
            <legend className="px-1 text-sm font-semibold text-neutral-700">Harga per Satuan</legend>
            <ul className="flex flex-col gap-2">
              {form.prices.map((p, i) => (
                <li key={i} className="flex items-end gap-2">
                  <div className="w-48">
                    <Select label="Satuan" value={String(p.unitId)}
                      onChange={(e) => setForm({ ...form, prices: form.prices.map((x, j) => j === i ? { ...x, unitId: Number(e.target.value) } : x) })}
                      options={unitOptions(units)} />
                  </div>
                  <div className="w-40">
                    <Select label="Jenis" value={p.priceType}
                      onChange={(e) => setForm({ ...form, prices: form.prices.map((x, j) => j === i ? { ...x, priceType: e.target.value as 'purchase' | 'sale' } : x) })}
                      options={[{ value: 'purchase', label: 'Harga Beli' }, { value: 'sale', label: 'Harga Jual' }]} />
                  </div>
                  <div className="w-36">
                    <Input label="Nominal (Rp)" type="number" min="0" value={String(p.amount)}
                      onChange={(e) => setForm({ ...form, prices: form.prices.map((x, j) => j === i ? { ...x, amount: Number(e.target.value) } : x) })} />
                  </div>
                  <Button type="button" variant="secondary" size="sm" icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => setForm({ ...form, prices: form.prices.filter((_, j) => j !== i) })}>Hapus</Button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="secondary" size="sm" className="mt-2"
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => setForm({ ...form, prices: [...form.prices, { unitId: units[0]?.id ?? 1, priceType: 'sale', amount: 0 }] })}>
              Tambah Harga
            </Button>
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
    </div>
  )
}

/* =========================================================== page root ==== */

export function ProductsPage() {
  const [tab, setTab] = useState<Tab>('products')

  return (
    <div>
      <PageHeader
        title="Master Data"
        description="Kelola produk, kategori, satuan, supplier, dan pelanggan dalam satu tempat."
      />
      <TabBar active={tab} onChange={setTab} />
      {tab === 'products' && <ProductsTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'units' && <UnitsTab />}
      {tab === 'contacts' && <ContactsTab />}
    </div>
  )
}
