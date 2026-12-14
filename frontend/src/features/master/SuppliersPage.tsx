/** Supplier — CRUD dengan pencarian dan filter status. */

import { useState, type FormEvent } from 'react'
import { PageHeader, Pagination } from '@/components/shared'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { useAuth } from '@/features'
import { useSaveSupplier, useSuppliers } from '@/hooks/useMaster'
import type { Supplier } from '@/types'

type FormState = {
  name: string
  contactPerson: string
  phone: string
  address: string
  status: 'active' | 'inactive'
}

const EMPTY: FormState = { name: '', contactPerson: '', phone: '', address: '', status: 'active' }

export function SuppliersPage() {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'active' | 'inactive' | ''>('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [formError, setFormError] = useState<string | null>(null)

  const query = useSuppliers({ search, page, pageSize: 10 })
  const save = useSaveSupplier()
  const canManage = hasPermission('suppliers.manage')

  const openForm = (supplier: Supplier | null) => {
    setEditing(supplier)
    setForm(
      supplier
        ? {
            name: supplier.name,
            contactPerson: supplier.contactPerson ?? '',
            phone: supplier.phone ?? '',
            address: supplier.address ?? '',
            status: supplier.status,
          }
        : EMPTY,
    )
    setFormError(null)
    setOpen(true)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setFormError('Nama supplier wajib diisi.')
      return
    }
    save.mutate(
      {
        id: editing?.id,
        input: {
          name: form.name,
          contactPerson: form.contactPerson,
          phone: form.phone,
          address: form.address,
          status: form.status,
        },
      },
      {
        onSuccess: () => setOpen(false),
        onError: (err) => setFormError(err instanceof Error ? err.message : 'Gagal menyimpan.'),
      },
    )
  }

  return (
    <div>
      <PageHeader
        title="Supplier"
        description="Mitra pemasok untuk transaksi pembelian."
        actions={canManage ? <Button onClick={() => openForm(null)}>Tambah Supplier</Button> : null}
      />

      <div className="mb-3 flex flex-wrap gap-3">
        <div className="w-full max-w-xs">
          <Input
            label="Cari"
            placeholder="Nama, kontak, atau telepon"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="w-44">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'active' | 'inactive' | '')}
            options={[
              { value: '', label: 'Semua' },
              { value: 'active', label: 'Aktif' },
              { value: 'inactive', label: 'Nonaktif' },
            ]}
          />
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white">
        {query.isPending ? (
          <p className="p-4 text-sm text-neutral-500">Memuat…</p>
        ) : query.isError ? (
          <p role="alert" className="p-4 text-sm text-destructive-600">
            Gagal memuat supplier.{' '}
            <button className="underline" onClick={() => void query.refetch()}>
              Coba lagi
            </button>
          </p>
        ) : query.data && query.data.items.length > 0 ? (
          <ul className="divide-y divide-neutral-100">
            {query.data.items
              .filter((s) => (status ? s.status === status : true))
              .map((s) => (
                <li
                  key={s.id}
                  className="grid grid-cols-1 gap-1 px-4 py-3 md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-center md:gap-4"
                >
                  <span className="text-sm font-medium text-neutral-900">{s.name}</span>
                  <span className="text-sm text-neutral-500">{s.contactPerson ?? '—'}</span>
                  <span className="text-sm text-neutral-500">{s.phone ?? '—'}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.status === 'active' ? 'success' : undefined}>
                      {s.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                    {canManage ? (
                      <Button size="sm" variant="secondary" onClick={() => openForm(s)}>
                        Ubah
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-sm text-neutral-500">Belum ada supplier.</p>
        )}
      </div>

      {query.data ? (
        <Pagination
          page={query.data.page}
          pageSize={query.data.pageSize}
          total={query.data.total}
          onPageChange={setPage}
        />
      ) : null}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Ubah Supplier' : 'Tambah Supplier'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="supplier-form" loading={save.isPending}>
              Simpan
            </Button>
          </>
        }
      >
        <form id="supplier-form" onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Input
            label="Nama Supplier"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Kontak Person"
            value={form.contactPerson}
            onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
          />
          <Input
            label="Telepon"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as FormState['status'] })}
            options={[
              { value: 'active', label: 'Aktif' },
              { value: 'inactive', label: 'Nonaktif' },
            ]}
          />
          <div className="sm:col-span-2">
            <Textarea
              label="Alamat"
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          {formError ? (
            <p role="alert" className="text-sm text-destructive-600 sm:col-span-2">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>
    </div>
  )
}
