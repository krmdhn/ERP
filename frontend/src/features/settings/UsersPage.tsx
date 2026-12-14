/** Pengguna dan Role (PRD 4): daftar + ubah role/status (mock; API PENDING). */

import { useState } from 'react'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Button, Input, Modal, Select } from '@/components/ui'
import { ROLE_LABELS } from '@/config/permissions'
import { permissionsForRole } from '@/config/permissions'
import { useUsers, useUpdateUser } from '@/hooks/useUsers'
import { useAuth } from '@/features'
import type { Role, User } from '@/types'

const ROLE_OPTIONS = (Object.keys(ROLE_LABELS) as Role[]).map((r) => ({
  value: r,
  label: ROLE_LABELS[r],
}))

export function UsersPage() {
  const { session } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<User | null>(null)
  const [role, setRole] = useState<Role>('staff_gudang')
  const [error, setError] = useState<string | null>(null)

  const query = useUsers({ search, page, pageSize: 10 })
  const update = useUpdateUser()

  const openEdit = (user: User) => {
    setEditing(user)
    setRole(user.role)
    setError(null)
  }

  const columns: Array<DataTableColumn<User>> = [
    { key: 'name', header: 'Nama', render: (u) => <span className="font-medium text-neutral-900">{u.name}</span> },
    { key: 'email', header: 'Email', render: (u) => u.email },
    { key: 'role', header: 'Role', render: (u) => <Badge variant="info">{ROLE_LABELS[u.role]}</Badge> },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <Badge variant={u.status === 'active' ? 'success' : 'neutral'}>
          {u.status === 'active' ? 'Aktif' : 'Nonaktif'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (u) =>
        u.id === session?.user.id ? (
          <span className="text-xs text-neutral-400">Akun Anda</span>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => openEdit(u)}>
            Ubah
          </Button>
        ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Pengguna dan Role"
        description="Kelola role dan status akun. Permission mengikuti role (mock; menunggu matrix backend)."
      />

      <div className="mb-3 max-w-xs">
        <Input
          label="Cari"
          placeholder="Nama atau email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data?.items}
          getRowKey={(u) => u.id}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Tidak ada pengguna"
        />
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
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={`Ubah Pengguna — ${editing?.name ?? ''}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button
              loading={update.isPending}
              onClick={() => {
                if (!editing) return
                update.mutate(
                  { id: editing.id, role, status: editing.status },
                  {
                    onSuccess: () => setEditing(null),
                    onError: (e) =>
                      setError(e instanceof Error ? e.message : 'Gagal menyimpan.'),
                  },
                )
              }}
            >
              Simpan
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            options={ROLE_OPTIONS}
          />
          <div>
            <p className="mb-1 text-sm font-medium text-neutral-700">Permission ({role}):</p>
            <div className="flex flex-wrap gap-1.5">
              {permissionsForRole(role).map((p) => (
                <Badge key={p}>{p}</Badge>
              ))}
            </div>
          </div>
          <Button
            variant={editing?.status === 'active' ? 'destructive' : 'secondary'}
            size="sm"
            onClick={() => {
              if (!editing) return
              update.mutate(
                {
                  id: editing.id,
                  status: editing.status === 'active' ? 'inactive' : 'active',
                },
                {
                  onSuccess: () => setEditing(null),
                  onError: (e) =>
                    setError(e instanceof Error ? e.message : 'Gagal menyimpan.'),
                },
              )
            }}
          >
            {editing?.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'} Akun
          </Button>
          {error ? (
            <p role="alert" className="text-sm text-destructive-600">
              {error}
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  )
}
