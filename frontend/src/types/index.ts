/**
 * Shared frontend TypeScript types (PRD section 9.3).
 *
 * These are the initial frontend contract shapes. They must be revised
 * against the real Laravel API contract before production integration —
 * they are NOT a claim that backend tables or endpoints exist.
 */

/* ---------------------------------------------------------------------------
 * Auth / Users / Roles
 * ------------------------------------------------------------------------- */

/** Application roles. */
export type Role = 'super_admin' | 'admin'

export type UserStatus = 'active' | 'inactive'

/** Permission identifiers. Must match backend RolesAndPermissionsSeeder. */
export type Permission =
  | 'dashboard.view'
  | 'users.manage'
  | 'products.manage'
  | 'products.view'
  | 'categories.view'
  | 'categories.manage'
  | 'units.view'
  | 'units.manage'
  | 'suppliers.manage'
  | 'suppliers.view'
  | 'customers.manage'
  | 'customers.view'
  | 'inventory.view'
  | 'inventory.adjust.request'
  | 'inventory.adjust.approve'
  | 'purchases.manage'
  | 'purchases.view'
  | 'sales.manage'
  | 'sales.view'
  | 'sales.invoice'
  | 'reports.view'
  | 'integrations.manage'
  | 'finance.view'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  permissions: Permission[]
  status: UserStatus
}

export interface LoginCredentials {
  email: string
  password: string
}

/** Result of a successful authentication call. */
export interface AuthSession {
  user: User
}

/* ---------------------------------------------------------------------------
 * Master data (initial shapes, API PENDING)
 * ------------------------------------------------------------------------- */

export interface Category {
  id: number
  name: string
  description?: string
}

export interface Unit {
  id: number
  name: string
  abbreviation: string
}

export interface Supplier {
  id: number
  name: string
  contactPerson?: string
  phone?: string
  address?: string
  status: 'active' | 'inactive'
}

export interface Customer {
  id: number
  name: string
  phone?: string
  address?: string
  status: 'active' | 'inactive'
}

export type ProductStatus = 'active' | 'inactive'

export interface Product {
  id: number
  sku: string
  name: string
  categoryId: number
  baseUnitId: number
  minimumStock: number
  description?: string
  status: ProductStatus
  costPrice?: number  // hanya ada jika finance.view
}

export interface ProductUnit {
  id: number
  productId: number
  unitId: number
  conversionFactor: number
}

export type PriceType = 'purchase' | 'sale'

export interface ProductPrice {
  id: number
  productId: number
  unitId: number
  priceType: PriceType
  amount: number
  effectiveDate: string
}

/* ---------------------------------------------------------------------------
 * Inventory (initial shapes, API PENDING)
 * ------------------------------------------------------------------------- */

export type StockStatus = 'normal' | 'low'

export interface StockBalance {
  productId: number
  warehouseId: number
  quantityBase: number
  baseUnit: string
}

export type MovementType = 'IN' | 'OUT' | 'ADJUSTMENT' | 'RETURN'

export interface StockMovement {
  id: number
  referenceNumber: string
  productId: number
  movementType: MovementType
  quantity: number
  unitId: number
  conversionFactor: number
  quantityBase: number
  createdAt: string
  createdBy: string
}

export type AdjustmentStatus = 'pending' | 'approved' | 'rejected'

export interface StockAdjustment {
  id: number
  productId: number
  currentSystemStock: number
  physicalCount: number
  difference: number
  reason: string
  description?: string
  status: AdjustmentStatus
  requestedBy: string
  reviewedBy?: string
  createdAt: string
}

/* ---------------------------------------------------------------------------
 * Purchases / Sales / Invoice (initial shapes, API PENDING)
 * ------------------------------------------------------------------------- */

export type PurchaseStatus =
  | 'DRAFT'
  | 'WAITING_RECEIPT'
  | 'RECEIVED'
  | 'COMPLETED'
  | 'CANCELLED'

export interface PurchaseItem {
  productId: number
  unitId: number
  conversionFactor: number
  quantity: number
  purchasePrice: number
  subtotal: number
}

export interface PurchaseOrder {
  id: number
  purchaseNumber: string
  supplierId: number
  date: string
  status: PurchaseStatus
  items: PurchaseItem[]
  totalAmount: number
  createdBy: string
}

export type SalesStatus = 'DRAFT' | 'COMPLETED' | 'CANCELLED'

export interface SalesItem {
  productId: number
  unitId: number
  conversionFactor: number
  quantity: number
  sellingPrice: number
  subtotal: number
}

export interface SalesOrder {
  id: number
  salesNumber: string
  customerId: number
  date: string
  status: SalesStatus
  items: SalesItem[]
  totalAmount: number
  createdBy: string
}

export interface Invoice {
  id: number
  invoiceNumber: string
  salesOrderId: number
  issuedAt: string
  totalAmount: number
}

/* ---------------------------------------------------------------------------
 * Dashboard (initial shapes, API PENDING)
 * ------------------------------------------------------------------------- */

export type {
  DashboardPeriod,
  DashboardRange,
  DashboardSummary,
  DashboardRecentTransaction,
  DashboardLowStockProduct,
} from './dashboard'

/* ---------------------------------------------------------------------------
 * List query / pagination helpers (API PENDING)
 * ------------------------------------------------------------------------- */

export interface ListQuery {
  /** Free-text search (name or code, server-side when supported). */
  search?: string
  page?: number
  pageSize?: number
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/** Row shapes joined for list pages (API PENDING). */

export interface StockRow {
  productId: number
  sku: string
  name: string
  categoryId: number
  categoryName: string
  availableStock: number
  baseUnit: string
  minimumStock: number
  status: 'normal' | 'low'
  /** Harga modal rata-rata per satuan dasar — hanya jika finance.view. */
  avgCost?: number
  /** Nilai persediaan = availableStock * avgCost — hanya jika finance.view. */
  inventoryValue?: number
}

export interface MovementRow {
  id: number
  referenceNumber: string
  productName: string
  movementType: MovementType
  /** movementLabel dari backend, atau fallback dari movementType. */
  movementLabel?: string
  quantity: number
  unit: string
  quantityBase: number
  createdAt: string
  createdBy: string
  description: string
}

export interface MarketTransferInput {
  productId: number
  unitId: number
  quantity: number
  direction: 'out' | 'return'
  notes?: string
}

export interface PurchaseListRow {
  id: number
  purchaseNumber: string
  date: string
  supplierName: string
  totalItems: number
  totalAmount: number
  status: PurchaseStatus
  createdBy: string
}

export interface SalesListRow {
  id: number
  salesNumber: string
  date: string
  customerName: string
  totalItems: number
  totalAmount: number
  status: SalesStatus
  createdBy: string
}

/* ---------------------------------------------------------------------------
 * Input DTOs (forms -> service layer). API PENDING.
 * ------------------------------------------------------------------------- */

export interface CategoryInput {
  name: string
  description?: string
}

export interface UnitInput {
  name: string
  abbreviation: string
}

export interface SupplierInput {
  name: string
  contactPerson?: string
  phone?: string
  address?: string
  status: 'active' | 'inactive'
}

export interface CustomerInput {
  name: string
  phone?: string
  address?: string
  status: 'active' | 'inactive'
}

export interface ProductUnitInput {
  unitId: number
  conversionFactor: number
}

export interface ProductPriceInput {
  unitId: number
  priceType: PriceType
  amount: number
}

export interface ProductInput {
  sku: string
  name: string
  categoryId: number
  baseUnitId: number
  minimumStock: number
  description?: string
  status: ProductStatus
  units: ProductUnitInput[]
  prices: ProductPriceInput[]
  costPrice?: number
}

export interface ProductListRow {
  id: number
  sku: string
  name: string
  categoryId: number
  categoryName: string
  baseUnit: string
  availableStock: number
  defaultSellingPrice: number | null
  minimumStock: number
  status: ProductStatus
}

export interface ProductDetail {
  product: Product
  units: ProductUnit[]
  prices: ProductPrice[]
  stock: number
}

export interface StockFilter extends ListQuery {
  categoryId?: number
  status?: 'normal' | 'low'
  /** Restrict to a single product (used by the adjustment form). */
  productId?: number
}

export interface MovementFilter extends ListQuery {
  dateFrom?: string
  dateTo?: string
  productId?: number
  movementType?: MovementType
  reference?: string
}

export interface AdjustmentInput {
  productId: number
  physicalCount: number
  reason: string
  description?: string
}

export interface StockInInput {
  productId: number
  unitId: number
  quantity: number
  /** Harga beli per satuan yang dipilih (unitId) — opsional, jika diisi update products.cost_price. */
  costPrice?: number
  /** Supplier opsional untuk barang masuk ini. */
  supplierId?: number
  notes?: string
  pricePcs?: number
  priceLusin?: number
  priceKodi?: number
}

export interface PurchaseItemInput {
  productId: number
  unitId: number
  quantity: number
  purchasePrice: number
}

export interface PurchaseInput {
  supplierId: number
  date: string
  supplierInvoiceNumber?: string
  notes?: string
  items: PurchaseItemInput[]
  post: boolean
}

export interface SalesItemInput {
  productId: number
  unitId: number
  quantity: number
  // sellingPrice intentionally omitted — backend resolves from product_prices
}

export interface SalesInput {
  customerId?: number
  customerName?: string
  date: string
  notes?: string
  items: SalesItemInput[]
  post: boolean
}

export interface PurchaseDetail extends PurchaseOrder {
  supplierName: string
  notes?: string
  supplierInvoiceNumber?: string
  items: Array<
    PurchaseOrder['items'][number] & { productName: string; unit: string }
  >
}

export interface SalesDetail extends SalesOrder {
  customerName: string
  notes?: string
  items: Array<SalesOrder['items'][number] & { productName: string; unit: string }>
}

export interface ReportFilter {
  dateFrom?: string
  dateTo?: string
  categoryId?: number
  supplierId?: number
  customerId?: number
  customerName?: string
  productId?: number
}

export interface PurchaseReportRow {
  date: string
  purchaseNumber: string
  supplierName: string
  productName: string
  quantity: number
  unit: string
  purchasePrice: number
  subtotal: number
}

export interface SalesReportRow {
  date: string
  salesNumber: string
  customerName: string
  productName: string
  quantity: number
  unit: string
  sellingPrice: number
  subtotal: number
  /** Snapshot harga modal per satuan dasar — hanya jika finance.view & unit_cost > 0. */
  unitCost?: number
  /** Harga pokok penjualan item ini — hanya jika finance.view & unit_cost > 0. */
  cogs?: number
  /** Laba item ini = subtotal - cogs — hanya jika finance.view & unit_cost > 0. */
  profit?: number
}

export interface InvoiceDetail {
  invoiceNumber: string
  salesOrderId: number
  salesNumber: string
  issuedAt: string
  customerName: string
  customerAddress?: string
  companyName?: string
  companyAddress?: string
  companyPhone?: string
  items: Array<{ productName: string; quantity: number; unit: string; unitPrice: number; subtotal: number }>
  totalAmount: number
}
