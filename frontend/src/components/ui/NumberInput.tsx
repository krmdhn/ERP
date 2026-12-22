/**
 * Input angka dengan pemisah ribuan otomatis (gaya Indonesia: titik setiap 3 digit).
 * Contoh: mengetik 50000 → ditampilkan "50.000", nilai onChange tetap "50000".
 *
 * Mendukung desimal; pisah desimal pakai koma (id-ID).
 * Props identik dengan Input kecuali value/onChange bertipe string
 * (agar kompatibel dengan state form yang ada).
 */
import { useRef, useState } from 'react'
import { Input, type InputProps } from './Input'

export type NumberInputProps = Omit<InputProps, 'type' | 'value' | 'onChange'> & {
  value: string
  onChange: (e: { target: { value: string } }) => void
  /** Jumlah digit desimal yang diizinkan (default 0 = bilangan bulat). */
  decimals?: number
}

function formatDisplay(raw: string, decimals: number): string {
  if (raw === '' || raw === '-') return raw
  // Pisahkan bagian integer dan desimal
  const [intPart, decPart] = raw.split('.')
  const intFormatted = (intPart ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  if (decimals > 0 && decPart !== undefined) {
    return `${intFormatted},${decPart}`
  }
  return intFormatted
}

function parseRaw(display: string): string {
  // Hapus titik pemisah ribuan; ganti koma desimal → titik
  return display.replace(/\./g, '').replace(',', '.')
}

export function NumberInput({
  value,
  onChange,
  decimals = 0,
  ...rest
}: NumberInputProps) {
  const [focused, setFocused] = useState(false)
  // Saat fokus: tampilkan angka mentah (mudah edit); saat blur: tampilkan terformat
  const inputRef = useRef<HTMLInputElement>(null)

  const displayValue = focused ? value : formatDisplay(value, decimals)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = parseRaw(e.target.value)
    // Izinkan string kosong, angka, dan titik desimal saja
    if (raw !== '' && !/^-?\d*\.?\d*$/.test(raw)) return
    onChange({ target: { value: raw } })
  }

  const handleFocus = () => {
    setFocused(true)
  }

  const handleBlur = () => {
    setFocused(false)
    // Simpan posisi kursor supaya tidak lompat; tidak diperlukan karena blur
  }

  return (
    <Input
      {...rest}
      ref={inputRef}
      type="text"
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  )
}
