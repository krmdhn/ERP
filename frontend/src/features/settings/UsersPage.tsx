/** Pengguna (super_admin only): daftar admin, tambah, reset password, aktif/nonaktif. */

import { useState } from 'react'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Button, Input, Modal } from '@/components/ui'
import { ROLE_LABELS } from '@/config/permissions'
import { useUsers, useCreateUser, useResetPassword, useUpdateUserStatus } from '@/hooks/useUsers'
import { useAuth } from '@/features'
import type { User } from '@/types'

type ModalMode = 'create' | 'resetPassword' | 'none'

export function UsersPage() {
  const { session } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [mode, setMode] = useState<ModalMode>('none')
  const [target, setTarget] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Create form state
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')

  // Reset password state
  const [newPw, setNewPw] = useState('')

  const query = useUsers({ search, page, pageSize: 10 })
  const createUser = useCreateUser()
  const resetPassword = useResetPassword()
  const updateStatus = useUpdateUserStatus()

  const closeModal = () => {
    setMode('none')
    setTarget(null)
    setError(null)
    setNewName('')
    setNewEmail('')
    setNewPassword('')
    setNewPw('')
  }

  const openCreate = () => {
    setMode('create')
    setError(null)
  }

  const openResetPassword = (user: User) => {
    setTarget(user)
    setNewPw('')
    setError(null)
    setMode('resetPassword')
  }

  const handleCreate = () => {
    setError(null)
    createUser.mutate(
      { name: newName, email: newEmail, password: newPassword },
      {
        onSuccess: closeModal,
        onError: (e) => setError(e instanceof Error ? e.message : 'Gagal membuat akun.'),
      },
    )
  }

  const handleResetPassword = () => {
    if (!target) return
    setError(null)
    resetPassword.mutate(
      { id: target.id, password: newPw },
      {
        onSuccess: closeModal,
        onError: (e) => setError(e instanceof Error ? e.message : 'Gagal mereset kata sandi.'),
      },
    )
  }

  const handleToggleStatus = (user: User) => {
    updateStatus.mutate(
      { id: user.id, status: user.status === 'active' ? 'inactive' : 'active' },
      { onError: (e) => setError(e instanceof Error ? e.message : 'Gagal mengubah status.') },
    )
  }

  const isSelf = (u: User) => u.id === session?.user.id
  const isSuperAdmin = (u: User) => u.role === 'super_admin'

  const columns: Array<DataTableColumn<User>> = [
    {
      key: 'name',
      header: 'Nama',
      render: (u) => <span className="font-medium text-neutral-900">{u.name}</span>,
    },
    { key: 'email', header: 'Email', render: (u) => u.email },
    {
      key: 'role',
      header: 'Role',
      render: (u) => <Badge variant="info">{ROLE_LABELS[u.role]}</Badge>,
    },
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
      render: (u) => {
        if (isSelf(u)) return <span className="text-xs text-neutral-400">Akun Anda</span>
        if (isSuperAdmin(u)) return <span className="text-xs text-neutral-400">Super Admin</span>
        return (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => openResetPassword(u)}>
              Reset Kata Sandi
            </Button>
            <Button
              size="sm"
              variant={u.status === 'active' ? 'destructive' : 'secondary'}
              onClick={() => handleToggleStatus(u)}
              loading={updateStatus.isPending}
            >
              {u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <div>
      <PageHeader
        title="Pengguna"
        description="Kelola akun admin. Hanya super_admin yang dapat mengakses halaman ini."
        actions={
          <Button onClick={openCreate}>+ Tambah Admin</Button>
        }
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

      {/* Modal: Tambah Admin */}
      <Modal
        open={mode === 'create'}
        onClose={closeModal}
        title="Tambah Admin"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Batal
            </Button>
            <Button loading={createUser.isPending} onClick={handleCreate}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Nama"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama lengkap"
          />
          <Input
            label="Email"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="email@contoh.com"
          />
          <Input
            label="Kata Sandi"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min. 8 karakter, huruf besar + angka"
          />
          {error ? (
            <p role="alert" className="text-sm text-destructive-600">
              {error}
            </p>
          ) : null}
        </div>
      </Modal>

      {/* Modal: Reset Kata Sandi */}
      <Modal
        open={mode === 'resetPassword'}
        onClose={closeModal}
        title={`Reset Kata Sandi — ${target?.name ?? ''}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Batal
            </Button>
            <Button loading={resetPassword.isPending} onClick={handleResetPassword}>
              Reset
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Kata Sandi Baru"
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="Min. 8 karakter, huruf besar + angka"
          />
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
