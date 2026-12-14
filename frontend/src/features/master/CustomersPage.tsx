/** Pelanggan — CRUD dengan pencarian dan filter status. */

import { useState, type FormEvent } from 'react'
import { PageHeader, Pagination } from '@/components/shared'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { useAuth } from '@/features'
import { useCustomers, useSaveCustomer } from '@/hooks/useMaster'
import type { Customer } from '@/types'

type FormState = {
  name: string
  phone: string
  address: string
  status: 'active' | 'inactive'
}

const EMPTY: FormState = { name: '', phone: '', address: '', status: 'active' }

export function CustomersPage() {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'active' | 'inactive' | ''>('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [formError, setFormError] = useState<string | null>(null)

  const query = useCustomers({ search, page, pageSize: 10 })
  const save = useSaveCustomer()
  const canManage = hasPermission('customers.manage')

  const openForm = (customer: Customer | null) => {
    setEditing(customer)
    setForm(
      customer
        ? {
            name: customer.name,
            phone: customer.phone ?? '',
            address: customer.address ?? '',
            status: customer.status,
          }
        : EMPTY,
    )
    setFormError(null)
    setOpen(true)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setFormError('Nama pelanggan wajib diisi.')
      return
    }
    save.mutate(
      {
        id: editing?.id,
        input: {
          name: form.name,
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
        title="Pelanggan"
        description="Data pelanggan untuk transaksi penjualan dan faktur."
        actions={canManage ? <Button onClick={() => openForm(null)}>Tambah Pelanggan</Button> : null}
      />

      <div className="mb-3 flex flex-wrap gap-3">
        <div className="w-full max-w-xs">
          <Input
            label="Cari"
            placeholder="Nama atau telepon"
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
            Gagal memuat pelanggan.{' '}
            <button className="underline" onClick={() => void query.refetch()}>
              Coba lagi
            </button>
          </p>
        ) : query.data && query.data.items.length > 0 ? (
          <ul className="divide-y divide-neutral-100">
            {query.data.items
              .filter((c) => (status ? c.status === status : true))
              .map((c) => (
                <li
                  key={c.id}
                  className="grid grid-cols-1 gap-1 px-4 py-3 md:grid-cols-[1.5fr_1fr_auto_auto] md:items-center md:gap-4"
                >
                  <span className="text-sm font-medium text-neutral-900">{c.name}</span>
                  <span className="text-sm text-neutral-500">{c.phone ?? '—'}</span>
                  <Badge variant={c.status === 'active' ? 'success' : undefined}>
                    {c.status === 'active' ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                  {canManage ? (
                    <Button size="sm" variant="secondary" onClick={() => openForm(c)}>
                      Ubah
                    </Button>
                  ) : null}
                </li>
              ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-sm text-neutral-500">Belum ada pelanggan.</p>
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
        title={editing ? 'Ubah Pelanggan' : 'Tambah Pelanggan'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="customer-form" loading={save.isPending}>
              Simpan
            </Button>
          </>
        }
      >
        <form id="customer-form" onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Input
            label="Nama Pelanggan"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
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
