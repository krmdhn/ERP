/**
 * Regression: mengetik di dalam Modal tidak boleh memindahkan fokus
 * ke tombol tutup. Penyebab lama: efek utama Modal bergantung pada
 * onClose (fungsi baru tiap render) sehingga fokus di-reset per ketikan.
 */
import { describe, expect, it } from 'vitest'
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from './Modal'
import { Input } from './Input'

function Harness() {
  const [open, setOpen] = useState(true)
  const [value, setValue] = useState('')
  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Ubah Produk"
    >
      <Input
        label="Nama Produk"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </Modal>
  )
}

describe('Modal focus stability', () => {
  it('mengetik "Beras" mempertahankan nilai dan fokus di input (onClose inline)', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const input = screen.getByLabelText(/Nama Produk/) as HTMLInputElement
    input.focus()

    await user.type(input, 'Beras')

    expect(input).toHaveValue('Beras')
    expect(input).toHaveFocus()
    expect(screen.getByRole('dialog', { name: 'Ubah Produk' })).toBeInTheDocument()
  })
})
