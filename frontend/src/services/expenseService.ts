import { apiRequest } from '@/api'
import { env } from '@/config'
import { delay } from '@/mocks/helpers'
import { todayIso } from '@/lib'

export interface ExpenseCategory {
  id: number
  name: string
}

export interface Expense {
  id: number
  categoryId: number
  categoryName: string
  date: string
  amount: number
  note: string | null
  createdBy: string
}

export interface ExpenseFilter {
  dateFrom?: string
  dateTo?: string
  expenseCategoryId?: number
  pageSize?: number
  page?: number
}

export interface ExpenseListResult {
  items: Expense[]
  total: number          // sum amount on current page
  count: number          // total rows matched
  page: number
  pageSize: number
}

export interface ExpenseInput {
  expenseCategoryId: number
  date: string
  amount: number
  note?: string
}

export interface ExpenseService {
  listCategories(): Promise<ExpenseCategory[]>
  createCategory(name: string): Promise<ExpenseCategory>
  list(filter: ExpenseFilter): Promise<ExpenseListResult>
  create(input: ExpenseInput): Promise<Expense>
  update(id: number, input: Partial<ExpenseInput>): Promise<Expense>
  remove(id: number): Promise<void>
}

// ── Mock ──────────────────────────────────────────────────────────────────────

const MOCK_CATEGORIES: ExpenseCategory[] = [
  { id: 1, name: 'Gaji' },
  { id: 2, name: 'Sewa' },
  { id: 3, name: 'Listrik & Air' },
  { id: 4, name: 'Transportasi' },
  { id: 5, name: 'Lain-lain' },
]

let mockCatSeq = 6
let mockExpSeq = 1

const MOCK_EXPENSES: Expense[] = [
  { id: mockExpSeq++, categoryId: 1, categoryName: 'Gaji',          date: todayIso(), amount: 3_000_000, note: 'Gaji karyawan',       createdBy: 'Admin' },
  { id: mockExpSeq++, categoryId: 3, categoryName: 'Listrik & Air', date: todayIso(), amount: 450_000,   note: 'Tagihan listrik',      createdBy: 'Admin' },
  { id: mockExpSeq++, categoryId: 4, categoryName: 'Transportasi',  date: todayIso(), amount: 150_000,   note: 'Ongkos kirim barang',  createdBy: 'Admin' },
]

class MockExpenseService implements ExpenseService {
  async listCategories(): Promise<ExpenseCategory[]> {
    await delay()
    return [...MOCK_CATEGORIES]
  }
  async createCategory(name: string): Promise<ExpenseCategory> {
    await delay()
    if (MOCK_CATEGORIES.some((c) => c.name.toLowerCase() === name.toLowerCase()))
      throw new Error('Nama kategori sudah ada.')
    const cat: ExpenseCategory = { id: mockCatSeq++, name }
    MOCK_CATEGORIES.push(cat)
    return { ...cat }
  }
  async list(filter: ExpenseFilter): Promise<ExpenseListResult> {
    await delay()
    let rows = [...MOCK_EXPENSES]
    if (filter.dateFrom) rows = rows.filter((e) => e.date >= filter.dateFrom!)
    if (filter.dateTo)   rows = rows.filter((e) => e.date <= filter.dateTo!)
    if (filter.expenseCategoryId)
      rows = rows.filter((e) => e.categoryId === filter.expenseCategoryId)
    rows.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    const total = rows.reduce((s, e) => s + e.amount, 0)
    return { items: rows, total, count: rows.length, page: 1, pageSize: rows.length }
  }
  async create(input: ExpenseInput): Promise<Expense> {
    await delay()
    const cat = MOCK_CATEGORIES.find((c) => c.id === input.expenseCategoryId)
    if (!cat) throw new Error('Kategori tidak ditemukan.')
    const exp: Expense = {
      id: mockExpSeq++,
      categoryId: input.expenseCategoryId,
      categoryName: cat.name,
      date: input.date,
      amount: input.amount,
      note: input.note ?? null,
      createdBy: 'Admin',
    }
    MOCK_EXPENSES.unshift(exp)
    return { ...exp }
  }
  async update(id: number, input: Partial<ExpenseInput>): Promise<Expense> {
    await delay()
    const idx = MOCK_EXPENSES.findIndex((e) => e.id === id)
    if (idx === -1) throw new Error('Biaya tidak ditemukan.')
    const exp = { ...MOCK_EXPENSES[idx] } as Expense
    if (input.expenseCategoryId) {
      const cat = MOCK_CATEGORIES.find((c) => c.id === input.expenseCategoryId)
      exp.categoryId   = input.expenseCategoryId
      exp.categoryName = cat?.name ?? exp.categoryName
    }
    if (input.date)              exp.date   = input.date
    if (input.amount)            exp.amount = input.amount
    if (input.note !== undefined) exp.note  = input.note ?? null
    MOCK_EXPENSES[idx] = exp
    return { ...exp }
  }
  async remove(id: number): Promise<void> {
    await delay()
    const idx = MOCK_EXPENSES.findIndex((e) => e.id === id)
    if (idx === -1) throw new Error('Biaya tidak ditemukan.')
    MOCK_EXPENSES.splice(idx, 1)
  }
}

// ── Real API ──────────────────────────────────────────────────────────────────

class ApiExpenseService implements ExpenseService {
  async listCategories(): Promise<ExpenseCategory[]> {
    const res = await apiRequest<{ data: ExpenseCategory[] }>('/api/expense-categories')
    return res.data
  }
  async createCategory(name: string): Promise<ExpenseCategory> {
    const res = await apiRequest<{ data: ExpenseCategory }>('/api/expense-categories', {
      method: 'POST',
      body: { name },
    })
    return res.data
  }
  async list(filter: ExpenseFilter): Promise<ExpenseListResult> {
    const res = await apiRequest<ExpenseListResult>('/api/expenses', {
      params: {
        date_from:            filter.dateFrom,
        date_to:              filter.dateTo,
        expense_category_id:  filter.expenseCategoryId,
        page:                 filter.page,
        page_size:            filter.pageSize,
      },
    })
    return res
  }
  async create(input: ExpenseInput): Promise<Expense> {
    const res = await apiRequest<{ data: Expense }>('/api/expenses', {
      method: 'POST',
      body: {
        expense_category_id: input.expenseCategoryId,
        date:                input.date,
        amount:              input.amount,
        note:                input.note,
      },
    })
    return res.data
  }
  async update(id: number, input: Partial<ExpenseInput>): Promise<Expense> {
    const body: Record<string, unknown> = {}
    if (input.expenseCategoryId) body.expense_category_id = input.expenseCategoryId
    if (input.date)              body.date                = input.date
    if (input.amount)            body.amount              = input.amount
    if (input.note !== undefined) body.note               = input.note
    const res = await apiRequest<{ data: Expense }>(`/api/expenses/${id}`, {
      method: 'PUT',
      body,
    })
    return res.data
  }
  async remove(id: number): Promise<void> {
    await apiRequest(`/api/expenses/${id}`, { method: 'DELETE' })
  }
}

export function getExpenseService(): ExpenseService {
  return env.useMock ? new MockExpenseService() : new ApiExpenseService()
}
