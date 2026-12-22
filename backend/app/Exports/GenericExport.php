<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithColumnFormatting;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use Illuminate\Support\Collection;

/**
 * Satu class export generik yang dipakai oleh semua laporan.
 *
 * $rows    : Collection of associative arrays (data baris)
 * $headings: array kolom bahasa Indonesia, urut sama dengan keys $rows
 * $numericCols: set kolom (0-indexed) yang harus diformat sebagai angka,
 *              bukan string — Excel mengimpor angka sebagai teks jika tidak
 *              diberi format eksplisit.
 */
class GenericExport implements FromCollection, WithHeadings, WithColumnFormatting, WithStyles
{
    public function __construct(
        private readonly Collection $rows,
        private readonly array      $headings,
        private readonly array      $numericCols = [],   // 0-indexed column positions
        private readonly array      $moneyColLetters = [], // e.g. ['E', 'F'] for Rp columns
    ) {}

    public function collection(): Collection
    {
        return $this->rows->map(function (array $row) {
            return array_map(function ($cell) {
                // Angka tetap angka (int/float)
                if (is_int($cell) || is_float($cell)) {
                    return $cell;
                }
                // String berawalan = + - @ di-escape dengan apostrof
                // agar Excel tidak menginterpretasikan sebagai formula
                if (is_string($cell) && $cell !== '' && in_array($cell[0], ['=', '+', '-', '@'], true)) {
                    return "'" . $cell;
                }
                return $cell;
            }, array_values($row));
        });
    }

    public function headings(): array
    {
        return $this->headings;
    }

    /** Format money columns as Indonesian number (no Rp symbol — stays numeric). */
    public function columnFormats(): array
    {
        $formats = [];
        foreach ($this->moneyColLetters as $letter) {
            $formats[$letter] = '#,##0.00';
        }
        return $formats;
    }

    /** Bold header row. */
    public function styles(Worksheet $sheet): array
    {
        return [
            1 => ['font' => ['bold' => true]],
        ];
    }
}
