/** Satuan — daftar + CRUD (mis. pcs, lusin, dus). */

import { useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/shared'
import { Badge, Button, Input, Modal } from '@/components/ui'
import { useAuth } from '@/features'
import { useSaveUnit, useUnits } from '@/hooks/useMaster'
import type { Unit } from '@/types'

export function UnitsPage() {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Unit | null>(null)
  const [name, setName] = useState('')
  const [abbr, setAbbr] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const query = useUnits({ search })
  const save = useSaveUnit()
  const canManage = hasPermission('units.manage')

  const openForm = (unit: Unit | null) => {
    setEditing(unit)
    setName(unit?.name ?? '')
    setAbbr(unit?.abbreviation ?? '')
    setFormError(null)
    setOpen(true)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !abbr.trim()) {
      setFormError('Nama dan singkatan satuan wajib diisi.')
      return
    }
    save.mutate(
      { id: editing?.id, input: { name, abbreviation: abbr } },
      {
        onSuccess: () => setOpen(false),
        onError: (err) => setFormError(err instanceof Error ? err.message : 'Gagal menyimpan.'),
      },
    )
  }

  const units = query.data ?? []

  return (
    <div>
      <PageHeader
        title="Satuan"
        description="Satuan barang dasar; konversi antar satuan diatur per produk."
        actions={canManage ? <Button onClick={() => openForm(null)}>Tambah Satuan</Button> : null}
      />

      <div className="mb-3 max-w-xs">
        <Input
          label="Cari"
          placeholder="Nama atau singkatan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white">
        {query.isPending ? (
          <p className="p-4 text-sm text-neutral-500">Memuat…</p>
        ) : query.isError ? (
          <p role="alert" className="p-4 text-sm text-destructive-600">
            Gagal memuat satuan.{' '}
            <button className="underline" onClick={() => void query.refetch()}>
              Coba lagi
            </button>
          </p>
        ) : units.length > 0 ? (
          <ul className="divide-y divide-neutral-100">
            {units.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-neutral-900">{u.name}</p>
                  <p className="text-xs text-neutral-500">Singkatan: {u.abbreviation}</p>
                </div>
                {canManage ? (
                  <Button size="sm" variant="secondary" onClick={() => openForm(u)}>
                    Ubah
                  </Button>
                ) : (
                  <Badge>Terkunci</Badge>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-sm text-neutral-500">Belum ada satuan.</p>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Ubah Satuan' : 'Tambah Satuan'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="unit-form" loading={save.isPending}>
              Simpan
            </Button>
          </>
        }
      >
        <form id="unit-form" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Input
            label="Nama Satuan"
            required
            placeholder="mis. Pieces"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Singkatan"
            required
            placeholder="mis. pcs"
            value={abbr}
            onChange={(e) => setAbbr(e.target.value)}
          />
          {formError ? (
            <p role="alert" className="text-sm text-destructive-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>
    </div>
  )
}
