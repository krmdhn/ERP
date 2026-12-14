/**
 * E2E test user credentials — matches E2EUserSeeder.
 * These only exist in the isolated e2e.sqlite database.
 */

export const E2E_USERS = {
  superAdmin: {
    email:    'superadmin@e2e.test',
    password: 'E2eTest@123',
    role:     'super_admin',
    name:     'E2E Super Admin',
  },
  adminGudang: {
    email:    'admingudang@e2e.test',
    password: 'E2eTest@123',
    role:     'admin_gudang',
    name:     'E2E Admin Gudang',
  },
  staffGudang: {
    email:    'staffgudang@e2e.test',
    password: 'E2eTest@123',
    role:     'staff_gudang',
    name:     'E2E Staff Gudang',
  },
  staffSales: {
    email:    'staffsales@e2e.test',
    password: 'E2eTest@123',
    role:     'staff_penjualan',
    name:     'E2E Staff Penjualan',
  },
  management: {
    email:    'management@e2e.test',
    password: 'E2eTest@123',
    role:     'management',
    name:     'E2E Management',
  },
} as const

export type E2EUser = typeof E2E_USERS[keyof typeof E2E_USERS]

/** E2E master data constants (must match E2EMasterDataSeeder) */
export const E2E_DATA = {
  product: {
    sku:  'E2E-AMN-001',
    name: 'Air Mineral 600ml (E2E)',
    // Conversion factors
    pcsPerLusin: 12,
    pcsPerDus:   48,
    // Sale prices
    pricePerPcs:   3000,
    pricePerLusin: 34000,
    pricePerDus:   130000,
    // Purchase price per dus
    purchasePricePerDus: 95000,
  },
  supplier: { name: 'PT Sumber E2E' },
  customer: { name: 'Toko E2E Jaya' },
  category: { name: 'Minuman' },
} as const
