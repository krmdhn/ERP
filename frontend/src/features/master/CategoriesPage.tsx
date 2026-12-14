/** Kategori — CRUD sederhana dengan modal + validasi. */

import { useState, type FormEvent } from 'react'
import { PageHeader, Pagination } from '@/components/shared'
import { Badge, Button, Input, Modal, Textarea } from '@/components/ui'
import { useAuth } from '@/features'
import { useCategories, useSaveCategory } from '@/hooks/useMaster'
import type { Category } from '@/types'

export function CategoriesPage() {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Category | null>(null)
  const [open, setOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const query = useCategories({ search, page, pageSize: 10 })
  const save = useSaveCategory()
  const canManage = hasPermission('categories.manage')

  const openForm = (category: Category | null) => {
    setEditing(category)
    setName(category?.name ?? '')
    setDescription(category?.description ?? '')
    setFormError(null)
    setOpen(true)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setFormError('Nama kategori wajib diisi.')
      return
    }
    save.mutate(
      { id: editing?.id, input: { name, description } },
      {
        onSuccess: () => setOpen(false),
        onError: (err) => setFormError(err instanceof Error ? err.message : 'Gagal menyimpan.'),
      },
    )
  }

  return (
    <div>
      <PageHeader
        title="Kategori"
        description="Kelompok produk untuk pengelompokan dan filter laporan."
        actions={
          canManage ? (
            <Button onClick={() => openForm(null)}>Tambah Kategori</Button>
          ) : null
        }
      />

      <div className="mb-3 max-w-xs">
        <Input
          label="Cari"
          placeholder="Nama atau deskripsi kategori"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white">
        <div className="hidden grid-cols-[1fr_1fr_auto] gap-4 border-b border-neutral-200 px-4 py-2.5 text-xs uppercase tracking-wide text-neutral-500 md:grid">
          <span>Nama</span>
          <span>Deskripsi</span>
          <span>Aksi</span>
        </div>
        {query.isPending ? (
          <p className="p-4 text-sm text-neutral-500">Memuat…</p>
        ) : query.isError ? (
          <p role="alert" className="p-4 text-sm text-destructive-600">
            Gagal memuat kategori.{' '}
            <button className="underline" onClick={() => void query.refetch()}>
              Coba lagi
            </button>
          </p>
        ) : query.data && query.data.items.length > 0 ? (
          <ul className="divide-y divide-neutral-100">
            {query.data.items.map((c) => (
              <li
                key={c.id}
                className="grid grid-cols-1 gap-1 px-4 py-3 md:grid-cols-[1fr_1fr_auto] md:items-center md:gap-4"
              >
                <span className="text-sm font-medium text-neutral-900">{c.name}</span>
                <span className="text-sm text-neutral-500">{c.description ?? '—'}</span>
                <div className="flex gap-2">
                  {canManage ? (
                    <Button size="sm" variant="secondary" onClick={() => openForm(c)}>
                      Ubah
                    </Button>
                  ) : (
                    <Badge>Terkunci</Badge>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-sm text-neutral-500">
            Belum ada kategori{search ? ' yang cocok dengan pencarian' : ''}.
          </p>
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
        title={editing ? 'Ubah Kategori' : 'Tambah Kategori'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="category-form" loading={save.isPending}>
              Simpan
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Input
            label="Nama Kategori"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={formError && !name.trim() ? formError : undefined}
          />
          <Textarea
            label="Deskripsi"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {formError && name.trim() ? (
            <p role="alert" className="text-sm text-destructive-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>
    </div>
  )
}
