# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# INTEGRATED WAREHOUSE ERP
## Frontend Development Specification

**Document Version:** 1.0  
**Project Type:** Warehouse Management ERP  
**Development Scope:** Frontend Only  
**Target Platform:** Responsive Web Application  
**Primary Language:** Indonesian (id-ID)

---

# 1. PROJECT OVERVIEW

## 1.1 Product Description

Integrated Warehouse ERP adalah aplikasi manajemen gudang berbasis web yang digunakan untuk mengelola pencatatan persediaan, transaksi pembelian, transaksi penjualan, pengelolaan produk, pengendalian stok, serta pelaporan operasional gudang.

Aplikasi dikembangkan untuk satu lokasi gudang dengan estimasi 6–20 pengguna yang memiliki hak akses berbeda berdasarkan peran masing-masing.

Aplikasi harus dapat digunakan melalui desktop, laptop, tablet, dan smartphone menggunakan browser.

Frontend harus dirancang untuk terintegrasi dengan backend Laravel REST API dan database PostgreSQL.

## 1.2 Primary Objectives

1. Mempermudah pencatatan barang masuk dan barang keluar.
2. Menyediakan informasi stok yang akurat dan dapat diperbarui secara real-time.
3. Mendukung beberapa jenis satuan dan harga untuk setiap produk.
4. Mengotomatisasi perubahan stok berdasarkan transaksi yang berhasil diposting.
5. Menyediakan laporan pembelian, penjualan, dan persediaan.
6. Mendukung export Excel dan integrasi Google Spreadsheet.
7. Menyediakan pembuatan dan pencetakan faktur penjualan.
8. Mengatur hak akses pengguna sesuai tanggung jawab.
9. Menyediakan antarmuka yang konsisten, responsif, dan mudah digunakan.

## 1.3 Project Constraints

Hal-hal berikut merupakan ketentuan yang wajib dipatuhi:

- Sistem hanya menangani satu gudang.
- Sistem merupakan web application, bukan native Android atau iOS application.
- Jumlah pengguna yang ditargetkan adalah 6–20 orang.
- Transaksi utama terdiri dari pembelian dan penjualan.
- Database utama adalah PostgreSQL melalui backend.
- Google Sheets hanya menjadi media pelaporan, bukan database utama.
- Stok harus menggunakan satuan dasar sebagai acuan perhitungan.
- Setiap transaksi yang diposting harus mempunyai riwayat perubahan stok.
- Frontend tidak boleh menghitung atau mengubah stok sebagai sumber data utama.
- Frontend tidak boleh mengasumsikan keberhasilan transaksi sebelum backend memberikan respons sukses.

---

# 2. STRICT DEVELOPMENT INSTRUCTIONS FOR AI CODING AGENT

Bagian ini merupakan instruksi wajib untuk AI coding agent.

## 2.1 No Hallucination Policy

AI coding agent wajib mengikuti semua ketentuan berikut:

1. Jangan menciptakan fitur yang tidak tercantum dalam dokumen PRD.
2. Jangan menambahkan modul, halaman, workflow, atau business logic berdasarkan asumsi pribadi.
3. Jangan mengarang endpoint API, response API, database schema, maupun data backend.
4. Jangan mengklaim integrasi Google Sheets, WebSocket, export, atau authentication telah berjalan apabila belum terhubung ke layanan sebenarnya.
5. Jangan membuat tombol yang hanya memiliki tampilan tetapi tidak mempunyai fungsi.
6. Jangan membuat data demo seolah-olah merupakan data produksi.
7. Jangan menggunakan random data atau random number untuk mengisi dashboard, tabel, dan laporan.
8. Jangan mengubah perhitungan stok dan konversi satuan yang telah ditentukan.
9. Jangan menambahkan fitur akuntansi, pembayaran, atau keuangan yang belum disetujui.
10. Jika terdapat requirement yang belum jelas, jangan membuat keputusan bisnis sendiri. Catat sebagai OPEN DECISION dan gunakan placeholder yang jelas.
11. Jangan menghapus atau mengganti implementasi yang telah tersedia di repository tanpa alasan dan tanpa memeriksa dampaknya.
12. Jangan menggunakan browser local storage sebagai database utama.
13. Jangan menyimpan credential Google API atau secret backend di frontend.
14. Jangan menganggap mock response sebagai bukti bahwa backend telah bekerja.

## 2.2 Repository Inspection Rules

Sebelum menulis kode:

1. Periksa seluruh struktur folder repository.
2. Periksa package.json dan dependency yang sudah tersedia.
3. Identifikasi framework, build tool, routing, styling, dan struktur komponen yang telah digunakan.
4. Periksa apakah terdapat existing UI components atau design system.
5. Periksa file konfigurasi environment.
6. Periksa apakah terdapat backend API contract atau dokumentasi API.

Jangan langsung membuat ulang project menggunakan Vite apabila repository sudah menggunakan build tool lain.

Jangan mengganti dependency yang sudah bekerja hanya karena preferensi pribadi.

Jika repository kosong, gunakan React + TypeScript + Vite sebagai konfigurasi awal.

## 2.3 Implementation Rules

- Gunakan TypeScript dengan strict mode.
- Hindari penggunaan `any`.
- Gunakan reusable components.
- Pisahkan UI, business presentation logic, API services, types, dan hooks.
- Gunakan React Router untuk navigasi.
- Gunakan TanStack React Query untuk server state.
- Gunakan controlled forms dengan validasi.
- Buat loading, empty, success, dan error states untuk setiap halaman yang membutuhkan data.
- Hindari duplikasi komponen.
- Jangan menempatkan seluruh aplikasi dalam satu file.
- Jangan menggunakan hardcoded business logic yang berbeda-beda di banyak komponen.
- Semua nilai harga menggunakan format Rupiah.
- Semua tanggal ditampilkan menggunakan format Indonesia.
- Jangan menggunakan data placeholder di production mode.
- Jangan mengimplementasikan frontend dengan mengasumsikan bahwa backend sudah tersedia.

## 2.4 Working Protocol

Lakukan pengerjaan dengan urutan berikut:

PHASE 1 — Repository Inspection  
PHASE 2 — Requirement and Architecture Confirmation  
PHASE 3 — Project Structure  
PHASE 4 — Design System  
PHASE 5 — Authentication and Layout  
PHASE 6 — Dashboard  
PHASE 7 — Master Data  
PHASE 8 — Inventory Management  
PHASE 9 — Purchase Management  
PHASE 10 — Sales Management  
PHASE 11 — Reports and Invoice  
PHASE 12 — Google Sheets Integration Interface  
PHASE 13 — Testing and Validation

Selesaikan dan validasi satu fase sebelum melanjutkan ke fase berikutnya.

Setelah setiap fase, berikan ringkasan:
- File yang dibuat atau diubah.
- Fitur yang selesai.
- Fitur yang belum selesai.
- Error yang ditemukan.
- Hasil testing.
- Dependency terhadap backend.
- Requirement yang masih membutuhkan keputusan.

Jangan menyatakan proyek selesai jika masih ada fitur wajib yang belum berfungsi.

---

# 3. TECHNOLOGY STACK

Gunakan teknologi berikut sebagai target arsitektur frontend.

| Layer | Technology |
|---|---|
| Frontend Framework | React.js |
| Language | TypeScript |
| Build Tool | Vite (hanya jika repository kosong atau memang digunakan) |
| Styling | Tailwind CSS |
| Routing | React Router |
| Server State | TanStack React Query |
| Backend | Laravel REST API |
| Database | PostgreSQL |
| Real-time | Laravel Reverb / WebSocket |
| Reporting Integration | Google Sheets API melalui backend |
| Export | Excel melalui backend service |
| Invoice | PDF melalui backend atau print view |

Additional development rules:

- Gunakan dependency yang sudah tersedia jika memungkinkan.
- Hindari instalasi library yang tidak dibutuhkan.
- Jika membutuhkan icon, gunakan library yang sudah tersedia. Jika belum ada, Lucide React dapat digunakan.
- Jangan membuat backend Laravel di dalam repository frontend kecuali secara eksplisit diminta kemudian.
- Jangan meletakkan database credential di environment frontend.
- Frontend hanya berkomunikasi dengan backend melalui API contract.

---

# 4. USER ROLES AND ACCESS CONTROL

Aplikasi mempunyai lima role utama.

## 4.1 Super Admin

Hak akses:
- Melihat seluruh dashboard.
- Mengelola pengguna.
- Mengelola role dan permission.
- Mengelola master produk.
- Mengelola supplier dan pelanggan.
- Mengelola pembelian.
- Mengelola penjualan.
- Mengelola persediaan.
- Melihat seluruh laporan.
- Mengelola konfigurasi integrasi.

## 4.2 Admin Gudang

Hak akses:
- Melihat dashboard operasional.
- Mengelola produk, kategori, dan satuan.
- Mengelola supplier.
- Melihat pelanggan.
- Mengelola pembelian dan penerimaan barang.
- Melihat dan mengelola stok.
- Memproses atau menyetujui penyesuaian stok.
- Melihat kartu stok.
- Melihat laporan gudang.

## 4.3 Staff Gudang

Hak akses:
- Melihat daftar produk.
- Melihat ketersediaan stok.
- Melakukan input penerimaan barang berdasarkan transaksi pembelian.
- Melakukan pencatatan operasional barang masuk dan keluar sesuai permission.
- Mengajukan penyesuaian stok.
- Melihat riwayat transaksi yang diizinkan.

Staff Gudang tidak boleh menyetujui permintaan penyesuaian stok yang dibuat sendiri.

## 4.4 Staff Penjualan

Hak akses:
- Melihat produk dan harga jual.
- Melihat ketersediaan stok.
- Melihat pelanggan.
- Membuat transaksi penjualan.
- Melihat transaksi penjualan sendiri atau sesuai permission.
- Membuat dan mencetak faktur.

Staff Penjualan tidak boleh mengubah harga beli atau stok secara langsung.

## 4.5 Management

Hak akses:
- Melihat dashboard.
- Melihat laporan stok.
- Melihat laporan pembelian.
- Melihat laporan penjualan.
- Melihat laporan persediaan jika data penilaian tersedia.

Management memiliki akses read-only.

## 4.6 Permission Enforcement

Frontend harus:
- Menyesuaikan menu berdasarkan role.
- Menyembunyikan tombol yang tidak memiliki permission.
- Membatasi akses halaman.
- Menampilkan halaman Unauthorized atau Access Denied jika pengguna tidak mempunyai izin.

PENTING: Frontend permission hanya untuk pengalaman pengguna. Backend tetap menjadi sumber otoritatif untuk validasi hak akses.

Jika backend belum menyediakan permission matrix, gunakan konfigurasi mock yang terpisah dan jangan menganggapnya sebagai keamanan production.

---

# 5. APPLICATION STRUCTURE AND NAVIGATION

Aplikasi menggunakan sidebar navigation untuk desktop dan navigation drawer untuk smartphone.

## 5.1 Sidebar Menu

1. Dashboard
2. Master Data
   - Produk
   - Kategori
   - Satuan
   - Supplier
   - Pelanggan
3. Inventory
   - Stok Barang
   - Kartu Stok
   - Penyesuaian Stok
4. Pembelian
   - Daftar Pembelian
   - Tambah Pembelian
5. Penjualan
   - Daftar Penjualan
   - Tambah Penjualan
6. Laporan
   - Laporan Stok
   - Laporan Pembelian
   - Laporan Penjualan
   - Nilai Persediaan
7. Integrasi
   - Google Sheets
8. Pengaturan
   - Profil
   - Pengguna dan Role (sesuai permission)

Menu yang tidak dapat diakses pengguna harus disembunyikan.

## 5.2 Required Routes

| Route | Page |
|---|---|
| /login | Login |
| /dashboard | Dashboard |
| /master/products | Product Management |
| /master/categories | Category Management |
| /master/units | Unit Management |
| /master/suppliers | Supplier Management |
| /master/customers | Customer Management |
| /inventory/stock | Stock Management |
| /inventory/movements | Stock Card |
| /inventory/adjustments | Stock Adjustment |
| /purchases | Purchase List |
| /purchases/new | New Purchase |
| /purchases/:id | Purchase Detail |
| /sales | Sales List |
| /sales/new | New Sale |
| /sales/:id | Sales Detail |
| /reports/stock | Stock Report |
| /reports/purchases | Purchase Report |
| /reports/sales | Sales Report |
| /reports/valuation | Inventory Valuation |
| /integrations/google-sheets | Google Sheets Integration |
| /settings/profile | User Profile |
| /settings/users | User Management |

Route implementation must be consistent. Do not create additional routes unless they are needed for an explicitly defined feature.

---

# 6. FUNCTIONAL REQUIREMENTS

# 6.1 AUTHENTICATION MODULE

Route: /login

Required UI:
- Company or application logo.
- Email input.
- Password input.
- Show/hide password.
- Login button.
- Validation messages.
- Loading indicator.
- Authentication error message.

Behavior:
- User submits email and password.
- Frontend sends request to authentication service.
- If authentication succeeds, redirect to dashboard.
- If authentication fails, display the backend error message.
- Unauthenticated users cannot access protected pages.
- Logout must invalidate the current authenticated session through the configured auth service.

Do not implement Google login, registration, two-factor authentication, or other authentication methods unless separately approved.

The exact authentication mechanism must follow the backend contract. Do not independently assume token storage or cookie configuration.

# 6.2 DASHBOARD MODULE

Route: /dashboard

Dashboard must display the following information:

SUMMARY CARDS:
1. Total Products.
2. Total Available Stock.
3. Purchases Today.
4. Sales Today.
5. Low Stock Products.

ADDITIONAL INFORMATION:
- Recent transactions.
- Low stock product list.
- Stock movement summary.
- Sales summary.
- Purchase summary.

FILTERS:
- Today.
- Last 7 Days.
- Last 30 Days.
- Custom Date Range.

Dashboard rules:
- All displayed metrics must come from backend responses.
- No random metrics.
- No fabricated charts.
- No hardcoded transaction history.
- If data is unavailable, show a clear empty state.
- If API fails, show an error state with retry action.
- Every dashboard metric must have a defined data source.

Do not display profit, margin, or financial performance KPIs unless the backend provides validated calculation results and the accounting method has been approved.

# 6.3 PRODUCT MANAGEMENT

Route: /master/products

Product list must contain:

| Column | Description |
|---|---|
| SKU | Unique product code |
| Product Name | Product name |
| Category | Product category |
| Base Unit | Main stock unit |
| Available Stock | Current available quantity |
| Selling Price | Default or applicable selling price |
| Minimum Stock | Stock alert threshold |
| Status | Active or inactive |
| Action | View, Edit |

Required functionality:
- Search product by name or SKU.
- Filter by category.
- Filter by status.
- Pagination.
- Add product.
- Edit product.
- View product detail.
- Activate/deactivate product.

Product form:

1. SKU.
2. Product Name.
3. Category.
4. Base Unit.
5. Minimum Stock.
6. Description (optional).
7. Product Units.
8. Unit Conversion.
9. Purchase Prices.
10. Selling Prices.
11. Status.

Product validation:
- SKU must be unique.
- Product name is required.
- Category is required.
- Base unit is required.
- Conversion factor must be greater than zero.
- Price cannot be negative.
- A product must have a base unit conversion factor of 1.

Do not automatically generate product codes unless the backend provides an agreed SKU generation mechanism.

# 6.4 UNIT AND MULTI-UNIT PRICING

Every product has one base unit.

Additional units are configured at product level.

EXAMPLE DATA:

Product: Air Mineral 600 ml

| Unit | Conversion to Base Unit | Selling Price |
|---|---:|---:|
| Pcs | 1 | Rp3.000 |
| Lusin | 12 | Rp34.000 |
| Dus | 48 | Rp130.000 |

IMPORTANT:
The conversion values above are example data only. Do not hardcode these values for all products.

Each product has its own unit conversion configuration.

The frontend must support:
- Adding alternate units.
- Editing conversion factors.
- Defining purchase prices.
- Defining selling prices.
- Showing applicable price when a unit is selected.
- Showing the base unit equivalent in transaction previews.

Price data must be retrieved from the backend.

The price used in a posted transaction must be a transaction snapshot. Editing the product price must not modify completed historical transactions.

Do not calculate product profit or HPP until the inventory costing method has been approved.

# 6.5 INVENTORY MANAGEMENT

Route: /inventory/stock

Stock list must contain:

| Column | Description |
|---|---|
| SKU | Product code |
| Product | Product name |
| Category | Product category |
| Available Stock | Current stock |
| Base Unit | Stock unit |
| Minimum Stock | Minimum threshold |
| Stock Status | Normal or Low Stock |
| Action | View Stock Card |

Features:
- Search products.
- Filter by category.
- Filter by stock status.
- View stock details.
- View stock movement history.
- Display stock in base unit.

Stock status:
- Normal: available quantity is above minimum stock.
- Low Stock: available quantity is equal to or below minimum stock.

The frontend must not independently update the stock balance.

All stock changes must be processed through backend transaction services.

# 6.6 STOCK MOVEMENTS

Route: /inventory/movements

Display transaction history.

Required columns:
- Date and Time.
- Reference Number.
- Product.
- Movement Type.
- Quantity.
- Unit.
- Base Unit Equivalent.
- User.
- Description.

Movement types:
- IN: stock increase.
- OUT: stock decrease.
- ADJUSTMENT: approved stock correction.
- RETURN: only when the backend supports approved return transactions.

Filter:
- Date range.
- Product.
- Movement type.
- Reference number.

The stock card must display records retrieved from backend.

Do not fabricate historical stock movement records.

# 6.7 STOCK ADJUSTMENT

Route: /inventory/adjustments

Purpose:
To record differences between physical inventory and system inventory.

Form fields:
- Product.
- Current System Stock.
- Physical Count.
- Difference.
- Reason.
- Description.

Workflow:
1. Staff submits adjustment request.
2. System displays the adjustment request.
3. Authorized Admin reviews it.
4. Admin approves or rejects.
5. Approved adjustment is processed by backend.
6. Stock balance updates.
7. Adjustment is recorded in stock movement history.

Rules:
- Staff cannot approve their own adjustment.
- Stock adjustment must include a reason.
- The frontend must not change the stock balance directly.
- Pending or rejected adjustments must not affect stock.

# 6.8 PURCHASE MANAGEMENT

Routes:
- /purchases
- /purchases/new
- /purchases/:id

PURCHASE LIST:

Required columns:
- Purchase Number.
- Date.
- Supplier.
- Total Items.
- Total Amount.
- Status.
- Created By.
- Actions.

PURCHASE FORM:

Header:
- Purchase Number.
- Purchase Date.
- Supplier.
- Supplier Invoice Number (optional).

Purchase Items:
- Product.
- Unit.
- Quantity.
- Conversion Factor.
- Base Unit Equivalent.
- Purchase Price.
- Subtotal.

Footer:
- Total Quantity.
- Total Amount.
- Notes.
- Save Draft.
- Post/Confirm Purchase (based on permission and backend workflow).

PURCHASE CALCULATION:

Line Subtotal = Quantity × Unit Purchase Price

Base Quantity = Quantity × Conversion Factor

Example:
10 Dus × 48 Pcs = 480 Pcs

Purchase transaction must support different products in one transaction.

Purchase status:
- DRAFT
- WAITING_RECEIPT
- RECEIVED
- COMPLETED
- CANCELLED

Only backend-approved transitions may be executed.

Stock must increase only when the goods are confirmed as received and the backend successfully posts the relevant stock movement.

Do not increase stock when a purchase draft is saved.

# 6.9 SALES MANAGEMENT

Routes:
- /sales
- /sales/new
- /sales/:id

SALES LIST:

Required columns:
- Sales Number.
- Date.
- Customer.
- Total Items.
- Total Amount.
- Status.
- Created By.
- Actions.

SALES FORM:

Header:
- Sales Number.
- Sales Date.
- Customer.
- Notes.

Sales Items:
- Product.
- Available Stock.
- Unit.
- Quantity.
- Conversion Factor.
- Base Unit Equivalent.
- Selling Price.
- Subtotal.

Footer:
- Total Items.
- Total Amount.
- Save Draft.
- Post Sale.
- Generate Invoice (when eligible).

SALES CALCULATION:

Line Subtotal = Quantity × Unit Selling Price

Base Quantity = Quantity × Conversion Factor

Example:
2 Lusin × 12 Pcs = 24 Pcs

Validation:
- Product is required.
- Quantity must be greater than zero.
- Selling unit must be valid for the selected product.
- Backend must confirm the applicable price.
- Backend must validate available stock.
- Insufficient stock must prevent posting.
- Duplicate submission must not generate duplicate stock movements.
- Stock must not be modified by frontend calculations.

Sales status:
- DRAFT
- COMPLETED
- CANCELLED

The exact transition logic must match the backend API contract.

# 6.10 INVOICE MODULE

Invoice functionality is part of sales management.

Required invoice information:
- Company Information (provided by backend or configuration).
- Invoice Number.
- Transaction Date.
- Customer Name.
- Customer Address, if available.
- Product Details.
- Quantity.
- Unit.
- Unit Price.
- Subtotal.
- Grand Total.

Actions:
- Preview Invoice.
- Print Invoice.
- Download PDF, if backend provides PDF generation.

Invoice must use the original posted transaction values.

Do not fabricate tax, discount, payment status, bank account, or company legal information.

These fields must only be shown if explicitly supplied by the backend or confirmed configuration.

For browser print functionality, provide a dedicated print layout with A4-friendly formatting and hide unrelated application navigation elements.

# 6.11 REPORT MODULE

Routes:
- /reports/stock
- /reports/purchases
- /reports/sales
- /reports/valuation

STOCK REPORT:
- SKU.
- Product.
- Category.
- Available Stock.
- Base Unit.
- Minimum Stock.
- Stock Status.

PURCHASE REPORT:
- Purchase Date.
- Purchase Number.
- Supplier.
- Product.
- Quantity.
- Unit.
- Purchase Price.
- Subtotal.

SALES REPORT:
- Sales Date.
- Sales Number.
- Customer.
- Product.
- Quantity.
- Unit.
- Selling Price.
- Subtotal.

VALUATION REPORT:
- Product.
- Available Stock.
- Unit.
- Unit Cost.
- Inventory Value.

IMPORTANT:
Inventory valuation must not use an assumed costing method.

The Moving Weighted Average method is a proposed business decision and has not yet been formally approved.

Until the costing method and backend calculation are confirmed, show a clear unavailable or not configured state for valuation calculations. Do not generate fabricated inventory values.

REPORT FILTERS:
- Date Range.
- Product.
- Category.
- Supplier (for purchase).
- Customer (for sales).

EXPORT:
- Export Excel (.xlsx).
- Export must respect the current filters.
- Show loading state during export.
- Show error if export fails.
- Do not produce fake download files.

# 6.12 GOOGLE SHEETS INTEGRATION

Route: /integrations/google-sheets

Purpose:
Provide a frontend interface to monitor and initiate reporting synchronization.

Required UI:
- Integration Status.
- Connected Account (if provided by backend).
- Spreadsheet Information.
- Last Synchronization Date.
- Synchronization Status.
- Sync Now button.
- Synchronization History.
- Retry button for eligible failed jobs.

Synchronization categories:
1. Inventory Report.
2. Purchase Report.
3. Sales Report.

IMPORTANT:
- Google API credentials must never be exposed in frontend.
- Authentication and integration must be handled by backend.
- Do not simulate a successful Google connection.
- Do not display Connected if backend has not confirmed it.
- Do not stop warehouse transactions when Google Sheets is unavailable.
- Show synchronization failure clearly.
- Use backend-provided synchronization status.
- Use backend retry mechanism.

If the Google Sheets API is not yet configured, show Not Configured status and a clear explanatory message.

# 7. REAL-TIME STOCK UPDATE

Target mechanism:
Laravel Reverb / WebSocket.

Expected behavior:
1. User A posts a purchase or sales transaction.
2. Backend validates and saves transaction.
3. Backend updates stock.
4. Backend publishes stock update event.
5. User B receives the event.
6. Relevant stock data and dashboard queries are refreshed.

Frontend responsibilities:
- Connect to configured WebSocket service.
- Subscribe only to authorized channels.
- Refresh relevant React Query data when an event arrives.
- Display connection status.
- Handle disconnection and reconnection.
- Provide fallback data refresh behavior if connection is interrupted.

IMPORTANT:
A local JavaScript state update is not proof of real-time integration.

If WebSocket configuration is unavailable, show that live updates are not connected. Do not display fake live status.

# 8. UI/UX DESIGN REQUIREMENTS

## 8.1 General Visual Direction

Design style:
- Professional.
- Modern.
- Clean.
- Minimal.
- Corporate ERP.
- Data-focused.
- Consistent spacing and typography.
- Easy to operate during daily warehouse activities.

Avoid:
- Excessive gradients.
- Excessive animations.
- Unnecessary decorative illustrations.
- Oversized dashboard cards.
- Unnecessary glassmorphism.
- Random colors.
- Cluttered tables.
- Inconsistent button styles.

## 8.2 Layout

Desktop:
- Sidebar navigation.
- Top navigation bar.
- Main content area.
- Breadcrumb navigation.
- Responsive data tables.

Mobile:
- Mobile navigation drawer.
- Compact header.
- Responsive forms.
- Adapted table presentation.
- Touch-friendly buttons.
- No horizontal page overflow.

The interface must remain usable at common widths:
- 360px.
- 390px.
- 768px.
- 1024px.
- 1366px.
- 1440px.

Do not simply scale down desktop components. Adapt the layout to mobile interaction.

## 8.3 Design System

Establish consistent:
- Primary colors.
- Neutral colors.
- Semantic colors.
- Typography.
- Spacing.
- Border radius.
- Shadows.
- Input styles.
- Button styles.
- Table styles.
- Modal styles.
- Toast notifications.

Color semantics:
- Green: success or completed.
- Red: error or destructive action.
- Yellow/Amber: warning or pending.
- Blue: informational.
- Gray: neutral or inactive.

Do not use color alone to communicate status. Include readable status labels.

## 8.4 Common UI States

Every data-driven page must handle:

1. Loading state.
2. Empty state.
3. Error state.
4. Success feedback.
5. Disabled state.
6. Permission denied state.

Forms must display validation errors near the affected input.

Destructive operations must use confirmation dialogs.

All dialogs and mobile navigation must remain usable on small screens.

---

# 9. DATA CONTRACT AND API INTEGRATION RULES

The backend is Laravel REST API.

The API contract has not yet been supplied in this PRD.

Therefore, AI coding agent must not invent real API endpoints and claim they exist.

## 9.1 Service Layer

Create service abstractions for:

- authService
- userService
- productService
- categoryService
- unitService
- supplierService
- customerService
- inventoryService
- purchaseService
- salesService
- reportService
- invoiceService
- integrationService

UI components must not call fetch or axios directly.

Use centralized API client configuration, error handling, and response typing.

## 9.2 Mock Mode

Until the real API contract is supplied, frontend may use a separate mock service adapter.

Requirements:
- Mock mode must be explicitly configured.
- Use deterministic example data.
- Use realistic but clearly fictional records.
- Never use random values for operational data.
- Display a visible DEMO MODE indicator.
- Keep mock data separate from actual API services.
- Mock mode must not claim actual database persistence.
- Production mode must not silently fall back to mock data.
- Switching between mock and API adapters must not require rewriting page components.

## 9.3 Data Types

Define shared TypeScript types for:

User:
- id
- name
- email
- role
- permissions
- status

Product:
- id
- sku
- name
- categoryId
- baseUnitId
- minimumStock
- status

ProductUnit:
- id
- productId
- unitId
- conversionFactor

ProductPrice:
- id
- productId
- unitId
- priceType
- amount
- effectiveDate

StockBalance:
- productId
- warehouseId
- quantityBase
- baseUnit

StockMovement:
- id
- referenceNumber
- productId
- movementType
- quantity
- unitId
- conversionFactor
- quantityBase
- createdAt
- createdBy

PurchaseOrder:
- id
- purchaseNumber
- supplierId
- date
- status
- items
- totalAmount

SalesOrder:
- id
- salesNumber
- customerId
- date
- status
- items
- totalAmount

Invoice:
- id
- invoiceNumber
- salesOrderId
- issuedAt
- totalAmount

All frontend types must be revised according to the actual backend contract before production integration.

The types listed here are an initial frontend contract, not a claim that backend tables or endpoints already exist.

## 9.4 API Error Handling

Standardize frontend handling for:
- 400 Bad Request.
- 401 Unauthorized.
- 403 Forbidden.
- 404 Not Found.
- 409 Conflict.
- 422 Validation Error.
- 429 Too Many Requests.
- 500 Internal Server Error.
- Network Error.

Do not expose internal server stack traces to users.

---

# 10. SECURITY REQUIREMENTS

Frontend must implement:

- Protected routes.
- Permission-aware menus and actions.
- Secure session handling according to backend authentication contract.
- Input validation.
- Safe rendering of user-generated content.
- Confirmation for destructive actions.
- Prevention of accidental duplicate submissions.
- No exposed API secret.
- No sensitive information in console logs.
- No client-side assumption that hiding a button is sufficient authorization.

Never store Google credentials or backend secrets in public frontend environment variables.

Do not store authentication tokens in localStorage by default. Follow the confirmed backend authentication contract.

---

# 11. NON-FUNCTIONAL REQUIREMENTS

## Performance
- Avoid unnecessary component re-rendering.
- Paginate large datasets.
- Use server-side filtering and pagination when supported.
- Avoid fetching the same data repeatedly.
- Lazy-load appropriate pages.
- Provide loading indicators.

## Reliability
- Handle network interruptions.
- Prevent duplicate form submissions.
- Preserve unsaved form input when reasonable.
- Do not show success before server confirmation.
- Refresh data after successful mutations.
- Avoid stale stock display where the backend provides newer data.

## Accessibility
- Use semantic HTML.
- Provide accessible form labels.
- Support keyboard navigation.
- Ensure readable text contrast.
- Provide focus states.
- Make confirmation dialogs accessible.

## Responsive Support
- Desktop.
- Laptop.
- Tablet.
- Smartphone.

## Localization
- Language: Indonesian.
- Currency: IDR / Rupiah.
- Date formatting: Indonesian.
- Timezone: Asia/Jakarta.
- Numeric formatting must use Indonesian locale conventions.

---

# 12. EXPLICIT OUT-OF-SCOPE FEATURES

Do not develop these features in the current project version unless separately approved:

1. Multi-warehouse management.
2. Native Android application.
3. Native iOS application.
4. Offline-first synchronization.
5. Accounting and general ledger.
6. Accounts payable and accounts receivable.
7. Supplier payment management.
8. Customer payment gateway.
9. Payroll.
10. Employee attendance.
11. Barcode and QR scanner integration.
12. Batch and expiry-date management.
13. Serial number tracking.
14. Product manufacturing.
15. Automated purchasing recommendations.
16. AI forecasting.
17. Automated pricing recommendation.
18. Tax calculation and tax reporting.
19. Promotion and discount engine.
20. Multi-currency transactions.

Do not add these features simply because they are common in other ERP products.

---

# 13. OPEN BUSINESS DECISIONS

The following decisions have not been formally approved. Do not implement business logic based on assumptions.

## 13.1 Inventory Costing Method
Proposed: Moving Weighted Average.

Status: Pending approval.

Until approved, do not calculate HPP, profit, or inventory valuation using an assumed method.

## 13.2 Company Invoice Configuration
Pending:
- Company legal name.
- Company address.
- Company logo.
- Contact information.
- Invoice numbering format.
- Tax requirements, if any.

Do not invent company details.

## 13.3 Return Transactions
Purchase and sales returns have not been included in the initial agreed transaction scope.

Status: Excluded from initial MVP unless separately approved.

## 13.4 Transaction Approval
The exact approval workflow for purchase and sales transactions must follow the confirmed backend process.

Do not add a multi-level approval mechanism without approval.

## 13.5 Existing Inventory Opening Balance
The process for importing initial physical stock has not been specified.

Do not create automatic opening stock from mock product data.

---

# 14. ACCEPTANCE CRITERIA

The frontend is accepted only when the following conditions are satisfied.

## A. Authentication
- Login form validates required inputs.
- Protected routes are enforced.
- Logout works through configured authentication service.
- Unauthorized users cannot access restricted pages.

## B. Dashboard
- Dashboard displays backend-provided values.
- Filters work correctly.
- Loading, empty, and error states work.
- No random dashboard data is displayed.

## C. Product Management
- Product list displays correctly.
- Search and filters work.
- Product creation validates inputs.
- Product editing works.
- Alternate units can be configured.
- Conversion factors are displayed correctly.

## D. Inventory
- Stock list displays base-unit quantities.
- Stock card displays movement history.
- Low-stock status is calculated from the configured threshold.
- Adjustment workflow respects permission.
- Frontend never directly changes official stock balance.

## E. Purchasing
- Multiple product lines can be added.
- Unit selection works.
- Base-unit conversion is correct.
- Subtotal and transaction total are correct.
- Purchase posting follows backend response.
- Stock is not increased when a draft is saved.

## F. Sales
- Multiple product lines can be added.
- Unit-specific selling price is displayed.
- Base-unit conversion is correct.
- Insufficient stock is handled.
- Duplicate submission is prevented.
- Stock is updated only after backend confirms transaction completion.

## G. Invoice
- Invoice information matches original transaction data.
- Print layout is readable.
- Download is available only when implemented.
- No fabricated tax or company information.

## H. Reporting
- Filters work.
- Reports use backend data.
- Excel export respects filters.
- Failure is displayed if export fails.

## I. Google Sheets
- Integration status comes from backend.
- Sync action invokes actual integration service.
- Failure and retry status are displayed.
- No false connection-success message.

## J. Responsive Design
- All primary pages work at 360px width and above.
- No unintended horizontal overflow.
- Forms and tables remain usable.
- Navigation is accessible on mobile.

## K. Code Quality
- TypeScript strict mode passes.
- No critical runtime errors.
- No broken navigation.
- No dead buttons.
- No unused mock production data.
- No secret credentials in frontend.
- Existing functionality remains intact.

---

# 15. DEFINITION OF DONE

A module is considered complete only when:

1. Its UI is implemented.
2. Its required user interactions work.
3. Its forms have validation.
4. Its loading, empty, error, and success states exist.
5. Its role restrictions are implemented.
6. Its service layer is implemented.
7. Its TypeScript types are defined.
8. Its tests pass.
9. It has been checked at desktop and mobile breakpoints.
10. No required feature is represented only by a non-functional button or placeholder.

For features awaiting backend integration, status must be reported honestly as UI COMPLETE / API PENDING rather than FULLY IMPLEMENTED.

---

# 16. FINAL INSTRUCTION TO AI CODING AGENT

Build this application according to this PRD.

Do not attempt to redesign the business process.

Do not invent features.

Do not invent backend APIs.

Do not replace real integration with fake success responses.

Do not skip validation.

Do not use random data.

Do not mark incomplete modules as complete.

First inspect the repository and report the existing project structure, installed dependencies, and any conflicts with this specification.

Then prepare an implementation plan with:
- Existing architecture assessment.
- Proposed frontend folder structure.
- Required components.
- Required pages.
- Service layer.
- Data types.
- Implementation phases.
- Known dependencies and blockers.

Wait for explicit approval of the implementation plan before making large structural changes.

After approval, implement the application phase by phase, validate each phase, and maintain a clear implementation report.

The final result must be a maintainable, responsive, professional warehouse ERP frontend that follows the agreed business requirements and is ready for integration with the Laravel backend.
