/**
 * In-memory DEMO MODE "database" (PRD 9.2).
 *
 * - Deterministic, fictional seed data; no random values.
 * - Mutations only touch this in-memory store (per browser session);
 *   this is NOT production persistence and never claims to be.
 * - Only the mock service adapters consume this file.
 */

import type {
  Category,
  Customer,
  Product,
  ProductPrice,
  ProductUnit,
  PurchaseOrder,
  Role,
  SalesOrder,
  StockAdjustment,
  StockMovement,
  Supplier,
  Unit,
  User,
} from '@/types'
import { permissionsForRole } from '@/config/permissions'
import { DEMO_ACCOUNTS } from './users'

/* ------------------------------------------------------- master: categories */

export const categories: Category[] = [
  { id: 1, name: 'Minuman', description: 'Air mineral, kopi, teh' },
  { id: 2, name: 'Makanan Instan', description: 'Mi instan, makanan siap saji' },
  { id: 3, name: 'Bahan Pokok', description: 'Beras, minyak, gula, tepung' },
  { id: 4, name: 'Kebersihan', description: 'Sabun, pasta gigi, deterjen' },
]

/* ----------------------------------------------------------- master: units */

export const units: Unit[] = [
  { id: 1, name: 'Pieces', abbreviation: 'pcs' },
  { id: 2, name: 'Lusin', abbreviation: 'lusin' },
  { id: 3, name: 'Dus', abbreviation: 'dus' },
  { id: 4, name: 'Sak', abbreviation: 'sak' },
  { id: 5, name: 'Kilogram', abbreviation: 'kg' },
]

/* --------------------------------------------------------- master: supplier */

export const suppliers: Supplier[] = [
  { id: 1, name: 'PT Sumber Rejeki', contactPerson: 'Andi Wijaya', phone: '021-555-0101', address: 'Jl. Industri No. 10, Jakarta', status: 'active' },
  { id: 2, name: 'CV Mitra Persada', contactPerson: 'Bunga Lestari', phone: '021-555-0102', address: 'Jl. Raya Bekasi No. 4, Bekasi', status: 'active' },
  { id: 3, name: 'UD Tani Makmur', contactPerson: 'Slamet Riyadi', phone: '021-555-0103', address: 'Jl. Pasar Baru 21, Bogor', status: 'active' },
  { id: 4, name: 'PT Niaga Sejahtera', contactPerson: 'Ratna Kumala', phone: '021-555-0104', address: 'Jl. Sudirman Kav. 9, Jakarta', status: 'inactive' },
]

/* --------------------------------------------------------- master: customer */

export const customers: Customer[] = [
  { id: 1, name: 'Toko Makmur Jaya', phone: '021-555-0201', address: 'Jl. Merdeka 5, Depok', status: 'active' },
  { id: 2, name: 'Warung Barokah', phone: '021-555-0202', address: 'Jl. Kramat 12, Jakarta', status: 'active' },
  { id: 3, name: 'Koperasi Sehat Bersama', phone: '021-555-0203', address: 'Jl. Kenanga 8, Tangerang', status: 'active' },
  { id: 4, name: 'Kantin Sekolah Cerdas', phone: '021-555-0204', address: 'Jl. Pendidikan 3, Bekasi', status: 'inactive' },
]

/* ---------------------------------------------------------- master: product */

export const products: Product[] = [
  { id: 1, sku: 'SKU-AMN-600', name: 'Air Mineral 600 ml', categoryId: 1, baseUnitId: 1, minimumStock: 120, description: 'Air minum kemasan botol 600 ml.', status: 'active' },
  { id: 2, sku: 'SKU-KPI-25', name: 'Kopi Instan 25 g', categoryId: 1, baseUnitId: 1, minimumStock: 60, description: 'Kopi instan sachet 25 g.', status: 'active' },
  { id: 3, sku: 'SKU-MIE-IR', name: 'Mi Instan Goreng', categoryId: 2, baseUnitId: 1, minimumStock: 240, description: 'Mi instan rasa goreng 85 g.', status: 'active' },
  { id: 4, sku: 'SKU-SGM-1L', name: 'Sabun Cair 1 L', categoryId: 4, baseUnitId: 1, minimumStock: 36, description: 'Sabun cair mandi 1 liter.', status: 'active' },
  { id: 5, sku: 'SKU-BRS-5KG', name: 'Beras Premium 5 kg', categoryId: 3, baseUnitId: 4, minimumStock: 20, description: 'Beras premium kemasan 5 kg.', status: 'active' },
  { id: 6, sku: 'SKU-MNY-2L', name: 'Minyak Goreng 2 L', categoryId: 3, baseUnitId: 1, minimumStock: 48, description: 'Minyak goreng kelapa 2 liter.', status: 'active' },
  { id: 7, sku: 'SKU-TGG-500', name: 'Tepung Tapioka 500 g', categoryId: 3, baseUnitId: 1, minimumStock: 40, status: 'active' },
  { id: 8, sku: 'SKU-GBT-1KG', name: 'Gula Pasir 1 kg', categoryId: 3, baseUnitId: 5, minimumStock: 25, description: 'Gula pasir kristal putih.', status: 'inactive' },
]

/** Product-level unit conversions (base unit factor is always 1). */
export const productUnits: ProductUnit[] = [
  { id: 1, productId: 1, unitId: 1, conversionFactor: 1 },
  { id: 2, productId: 1, unitId: 2, conversionFactor: 12 },
  { id: 3, productId: 1, unitId: 3, conversionFactor: 48 },
  { id: 4, productId: 2, unitId: 1, conversionFactor: 1 },
  { id: 5, productId: 2, unitId: 2, conversionFactor: 12 },
  { id: 6, productId: 3, unitId: 1, conversionFactor: 1 },
  { id: 7, productId: 3, unitId: 2, conversionFactor: 12 },
  { id: 8, productId: 3, unitId: 3, conversionFactor: 40 },
  { id: 9, productId: 4, unitId: 1, conversionFactor: 1 },
  { id: 10, productId: 4, unitId: 3, conversionFactor: 12 },
  { id: 11, productId: 5, unitId: 4, conversionFactor: 1 },
  { id: 12, productId: 6, unitId: 1, conversionFactor: 1 },
  { id: 13, productId: 6, unitId: 3, conversionFactor: 6 },
  { id: 14, productId: 7, unitId: 1, conversionFactor: 1 },
  { id: 15, productId: 8, unitId: 5, conversionFactor: 1 },
]

/** Prices per product+unit, dated snapshots (PRD 6.4). */
export const productPrices: ProductPrice[] = [
  { id: 1, productId: 1, unitId: 1, priceType: 'purchase', amount: 2200, effectiveDate: '2026-11-01' },
  { id: 2, productId: 1, unitId: 2, priceType: 'purchase', amount: 25000, effectiveDate: '2026-11-01' },
  { id: 3, productId: 1, unitId: 3, priceType: 'purchase', amount: 95000, effectiveDate: '2026-11-01' },
  { id: 4, productId: 1, unitId: 1, priceType: 'sale', amount: 3000, effectiveDate: '2026-11-01' },
  { id: 5, productId: 1, unitId: 2, priceType: 'sale', amount: 34000, effectiveDate: '2026-11-01' },
  { id: 6, productId: 1, unitId: 3, priceType: 'sale', amount: 130000, effectiveDate: '2026-11-01' },
  { id: 7, productId: 2, unitId: 1, priceType: 'purchase', amount: 1800, effectiveDate: '2026-11-01' },
  { id: 8, productId: 2, unitId: 2, priceType: 'purchase', amount: 20000, effectiveDate: '2026-11-01' },
  { id: 9, productId: 2, unitId: 1, priceType: 'sale', amount: 2500, effectiveDate: '2026-11-01' },
  { id: 10, productId: 2, unitId: 2, priceType: 'sale', amount: 28000, effectiveDate: '2026-11-01' },
  { id: 11, productId: 3, unitId: 1, priceType: 'purchase', amount: 2600, effectiveDate: '2026-11-01' },
  { id: 12, productId: 3, unitId: 2, priceType: 'purchase', amount: 30000, effectiveDate: '2026-11-01' },
  { id: 13, productId: 3, unitId: 3, priceType: 'purchase', amount: 98000, effectiveDate: '2026-11-01' },
  { id: 14, productId: 3, unitId: 1, priceType: 'sale', amount: 3500, effectiveDate: '2026-11-01' },
  { id: 15, productId: 3, unitId: 2, priceType: 'sale', amount: 39000, effectiveDate: '2026-11-01' },
  { id: 16, productId: 3, unitId: 3, priceType: 'sale', amount: 135000, effectiveDate: '2026-11-01' },
  { id: 17, productId: 4, unitId: 1, priceType: 'purchase', amount: 14500, effectiveDate: '2026-11-01' },
  { id: 18, productId: 4, unitId: 3, priceType: 'purchase', amount: 168000, effectiveDate: '2026-11-01' },
  { id: 19, productId: 4, unitId: 1, priceType: 'sale', amount: 18000, effectiveDate: '2026-11-01' },
  { id: 20, productId: 4, unitId: 3, priceType: 'sale', amount: 210000, effectiveDate: '2026-11-01' },
  { id: 21, productId: 5, unitId: 4, priceType: 'purchase', amount: 62000, effectiveDate: '2026-11-01' },
  { id: 22, productId: 5, unitId: 4, priceType: 'sale', amount: 70000, effectiveDate: '2026-11-01' },
  { id: 23, productId: 6, unitId: 1, priceType: 'purchase', amount: 32000, effectiveDate: '2026-11-01' },
  { id: 24, productId: 6, unitId: 3, priceType: 'purchase', amount: 185000, effectiveDate: '2026-11-01' },
  { id: 25, productId: 6, unitId: 1, priceType: 'sale', amount: 36000, effectiveDate: '2026-11-01' },
  { id: 26, productId: 6, unitId: 3, priceType: 'sale', amount: 212000, effectiveDate: '2026-11-01' },
  { id: 27, productId: 7, unitId: 1, priceType: 'purchase', amount: 6000, effectiveDate: '2026-11-01' },
  { id: 28, productId: 7, unitId: 1, priceType: 'sale', amount: 7500, effectiveDate: '2026-11-01' },
  { id: 29, productId: 8, unitId: 5, priceType: 'purchase', amount: 16000, effectiveDate: '2026-11-01' },
  { id: 30, productId: 8, unitId: 5, priceType: 'sale', amount: 18000, effectiveDate: '2026-11-01' },
]

/* --------------------------------------------------------------- inventory */

/** Single-warehouse balances in base units. warehouseId 1 = Gudang Utama. */
export const stockBalances: Record<number, number> = {
  1: 48,   // Air Mineral (min 120) -> low
  2: 240,
  3: 96,   // Mi Instan (min 240) -> low
  4: 12,   // Sabun (min 36) -> low
  5: 30,
  6: 84,
  7: 55,
  8: 25,   // Gula (min 25) -> low (batas)
}

export const movements: StockMovement[] = [
  { id: 1, referenceNumber: 'PO-2026-0001', productId: 1, movementType: 'IN', quantity: 10, unitId: 3, conversionFactor: 48, quantityBase: 480, createdAt: '2026-12-08T09:15:00+07:00', createdBy: 'Budi Gudang' },
  { id: 2, referenceNumber: 'PO-2026-0001', productId: 3, movementType: 'IN', quantity: 5, unitId: 3, conversionFactor: 40, quantityBase: 200, createdAt: '2026-12-08T09:15:00+07:00', createdBy: 'Budi Gudang' },
  { id: 3, referenceNumber: 'SO-2026-0001', productId: 1, movementType: 'OUT', quantity: 2, unitId: 2, conversionFactor: 12, quantityBase: 24, createdAt: '2026-12-08T10:40:00+07:00', createdBy: 'Dodi Sales' },
  { id: 4, referenceNumber: 'SO-2026-0001', productId: 4, movementType: 'OUT', quantity: 3, unitId: 1, conversionFactor: 1, quantityBase: 3, createdAt: '2026-12-08T10:40:00+07:00', createdBy: 'Dodi Sales' },
  { id: 5, referenceNumber: 'SO-2026-0002', productId: 3, movementType: 'OUT', quantity: 1, unitId: 2, conversionFactor: 12, quantityBase: 12, createdAt: '2026-12-07T15:20:00+07:00', createdBy: 'Dodi Sales' },
  { id: 6, referenceNumber: 'PO-2026-0002', productId: 6, movementType: 'IN', quantity: 12, unitId: 3, conversionFactor: 6, quantityBase: 72, createdAt: '2026-12-07T08:05:00+07:00', createdBy: 'Budi Gudang' },
  { id: 7, referenceNumber: 'ADJ-2026-0001', productId: 7, movementType: 'ADJUSTMENT', quantity: 5, unitId: 1, conversionFactor: 1, quantityBase: -5, createdAt: '2026-12-06T16:45:00+07:00', createdBy: 'Sari Staff' },
]

export const adjustments: StockAdjustment[] = [
  {
    id: 1, productId: 7, currentSystemStock: 60, physicalCount: 55, difference: -5,
    reason: 'Barang rusak di rak B3', description: 'Kemasan sobek, dijual pecahan.',
    status: 'approved', requestedBy: 'Sari Staff', reviewedBy: 'Budi Gudang', createdAt: '2026-12-06T16:45:00+07:00',
  },
  {
    id: 2, productId: 2, currentSystemStock: 240, physicalCount: 236, difference: -4,
    reason: 'Selisih hasil stock opname',
    status: 'pending', requestedBy: 'Sari Staff', createdAt: '2026-12-08T11:00:00+07:00',
  },
]

/* -------------------------------------------------------------- purchasing */

export const purchases: PurchaseOrder[] = [
  {
    id: 1, purchaseNumber: 'PO-2026-0001', supplierId: 1, date: '2026-12-08',
    status: 'RECEIVED', createdBy: 'Budi Gudang', totalAmount: 4_530_000,
    items: [
      { productId: 1, unitId: 3, conversionFactor: 48, quantity: 10, purchasePrice: 95000, subtotal: 950_000 },
      { productId: 3, unitId: 3, conversionFactor: 40, quantity: 5, purchasePrice: 98000, subtotal: 490_000 },
      { productId: 2, unitId: 2, conversionFactor: 12, quantity: 20, purchasePrice: 20000, subtotal: 400_000 },
    ],
  },
  {
    id: 2, purchaseNumber: 'PO-2026-0002', supplierId: 2, date: '2026-12-07',
    status: 'WAITING_RECEIPT', createdBy: 'Budi Gudang', totalAmount: 2_220_000,
    items: [
      { productId: 6, unitId: 3, conversionFactor: 6, quantity: 12, purchasePrice: 185000, subtotal: 2_220_000 },
    ],
  },
  {
    id: 3, purchaseNumber: 'PO-2026-0003', supplierId: 3, date: '2026-12-05',
    status: 'COMPLETED', createdBy: 'Budi Gudang', totalAmount: 1_860_000,
    items: [
      { productId: 5, unitId: 4, conversionFactor: 1, quantity: 30, purchasePrice: 62000, subtotal: 1_860_000 },
    ],
  },
]

/* ------------------------------------------------------------------ sales */

export const sales: SalesOrder[] = [
  {
    id: 1, salesNumber: 'SO-2026-0001', customerId: 1, date: '2026-12-08',
    status: 'COMPLETED', createdBy: 'Dodi Sales', totalAmount: 548_000,
    items: [
      { productId: 1, unitId: 2, conversionFactor: 12, quantity: 2, sellingPrice: 34000, subtotal: 68_000 },
      { productId: 4, unitId: 3, conversionFactor: 12, quantity: 1, sellingPrice: 210000, subtotal: 210_000 },
      { productId: 3, unitId: 3, conversionFactor: 40, quantity: 2, sellingPrice: 135000, subtotal: 270_000 },
    ],
  },
  {
    id: 2, salesNumber: 'SO-2026-0002', customerId: 2, date: '2026-12-07',
    status: 'COMPLETED', createdBy: 'Dodi Sales', totalAmount: 126_000,
    items: [
      { productId: 3, unitId: 2, conversionFactor: 12, quantity: 1, sellingPrice: 39000, subtotal: 39_000 },
      { productId: 7, unitId: 1, conversionFactor: 1, quantity: 2, sellingPrice: 7500, subtotal: 15_000 },
      { productId: 5, unitId: 4, conversionFactor: 1, quantity: 1, sellingPrice: 70000, subtotal: 70_000 },
    ],
  },
  {
    id: 3, salesNumber: 'SO-2026-0003', customerId: 3, date: '2026-12-06',
    status: 'DRAFT', createdBy: 'Dodi Sales', totalAmount: 432_000,
    items: [
      { productId: 6, unitId: 3, conversionFactor: 6, quantity: 2, sellingPrice: 212000, subtotal: 424_000 },
    ],
  },
]

/* ------------------------------------------------------------------ users */

export const appUsers: User[] = DEMO_ACCOUNTS.map((acc, i) => ({
  id: i + 1,
  name: acc.name,
  email: acc.email,
  role: acc.role,
  permissions: permissionsForRole(acc.role),
  status: 'active' as const,
}))

/* ------------------------------------------------------------ id generator */

const idCounters: Record<string, number> = {}

/** Next deterministic id per collection name. */
export function nextId(collection: string): number {
  const current = idCounters[collection] ?? 1000
  const value = current + 1
  idCounters[collection] = value
  return value
}

/** Next document number, e.g. PO-2026-0004. */
export function nextNumber(prefix: 'PO' | 'SO' | 'ADJ', count: number): string {
  return `${prefix}-2026-${String(count + 1).padStart(4, '0')}`
}

export function userByName(name: string): User | undefined {
  return appUsers.find((u) => u.name === name)
}

export function userByRole(role: Role): User | undefined {
  return appUsers.find((u) => u.role === role)
}
