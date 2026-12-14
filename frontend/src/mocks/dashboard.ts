/**
 * Deterministic DEMO MODE dashboard data (PRD 6.2, 9.2).
 *
 * - Fixed, fictional values — no random numbers.
 * - Figures differ per period preset to exercise the filter UI.
 * - Dates are fixed fictional demo dates, clearly not production data.
 */

import type {
  DashboardLowStockProduct,
  DashboardRecentTransaction,
  DashboardSummary,
  DashboardPeriod,
} from '@/types/dashboard'

/** Fixed demo "today" reference: 2026-12-08 (deterministic). */
export const DEMO_TODAY = '2026-12-08'

const BASE: DashboardSummary = {
  totalProducts: 42,
  totalAvailableStock: 15_360,
  lowStockCount: 4,
  purchasesCount: 0,
  salesCount: 0,
  salesTotalAmount: 0,
  purchasesTotalAmount: 0,
  movementIn: 0,
  movementOut: 0,
  movementAdjustment: 0,
}

export const DEMO_DASHBOARD: Record<DashboardPeriod, DashboardSummary> = {
  today: {
    ...BASE,
    purchasesCount: 2,
    salesCount: 5,
    salesTotalAmount: 4_820_000,
    purchasesTotalAmount: 9_150_000,
    movementIn: 576,
    movementOut: 96,
    movementAdjustment: 0,
  },
  last7: {
    ...BASE,
    purchasesCount: 6,
    salesCount: 28,
    salesTotalAmount: 32_450_000,
    purchasesTotalAmount: 54_300_000,
    movementIn: 2_880,
    movementOut: 1_152,
    movementAdjustment: -24,
  },
  last30: {
    ...BASE,
    purchasesCount: 21,
    salesCount: 112,
    salesTotalAmount: 138_900_000,
    purchasesTotalAmount: 219_600_000,
    movementIn: 11_520,
    movementOut: 8_640,
    movementAdjustment: -96,
  },
  custom: {
    ...BASE,
    purchasesCount: 9,
    salesCount: 40,
    salesTotalAmount: 51_720_000,
    purchasesTotalAmount: 88_500_000,
    movementIn: 4_320,
    movementOut: 2_496,
    movementAdjustment: -48,
  },
}

export const DEMO_RECENT: DashboardRecentTransaction[] = [
  {
    id: 1,
    referenceNumber: 'PO-2026-0001',
    type: 'purchase',
    date: '2026-12-08T09:15:00+07:00',
    party: 'PT Sumber Rejeki',
    totalAmount: 5_400_000,
    status: 'RECEIVED',
  },
  {
    id: 2,
    referenceNumber: 'SO-2026-0001',
    type: 'sales',
    date: '2026-12-08T10:40:00+07:00',
    party: 'Toko Makmur Jaya',
    totalAmount: 1_850_000,
    status: 'COMPLETED',
  },
  {
    id: 3,
    referenceNumber: 'SO-2026-0002',
    type: 'sales',
    date: '2026-12-07T15:20:00+07:00',
    party: 'Warung Barokah',
    totalAmount: 640_000,
    status: 'COMPLETED',
  },
  {
    id: 4,
    referenceNumber: 'PO-2026-0002',
    type: 'purchase',
    date: '2026-12-07T08:05:00+07:00',
    party: 'CV Mitra Persada',
    totalAmount: 3_750_000,
    status: 'WAITING_RECEIPT',
  },
  {
    id: 5,
    referenceNumber: 'ADJ-2026-0001',
    type: 'adjustment',
    date: '2026-12-06T16:45:00+07:00',
    party: 'Gudang Utama',
    totalAmount: 0,
    status: 'APPROVED',
  },
]

export const DEMO_LOW_STOCK: DashboardLowStockProduct[] = [
  {
    productId: 12,
    sku: 'SKU-AMN-600',
    name: 'Air Mineral 600 ml',
    availableStock: 48,
    baseUnit: 'pcs',
    minimumStock: 120,
  },
  {
    productId: 18,
    sku: 'SKU-KPI-25',
    name: 'Kopi Instan 25 g',
    availableStock: 24,
    baseUnit: 'pcs',
    minimumStock: 60,
  },
  {
    productId: 27,
    sku: 'SKU-MIE-IR1',
    name: 'Mi Instan Goreng',
    availableStock: 96,
    baseUnit: 'pcs',
    minimumStock: 240,
  },
  {
    productId: 33,
    sku: 'SKU-SGM-1L',
    name: 'Sabun Cair 1 L',
    availableStock: 12,
    baseUnit: 'pcs',
    minimumStock: 36,
  },
]
