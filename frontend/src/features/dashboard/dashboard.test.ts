import { describe, expect, it } from 'vitest'
import { getDashboardService } from '@/services/dashboardService'
import { DEMO_DASHBOARD, DEMO_LOW_STOCK, DEMO_RECENT } from '@/mocks/dashboard'
import type { DashboardPeriod } from '@/types/dashboard'

const PERIODS: DashboardPeriod[] = ['today', 'last7', 'last30', 'custom']

describe('dashboard mock data (deterministic)', () => {
  it('defines a summary for every period preset', () => {
    for (const period of PERIODS) {
      expect(DEMO_DASHBOARD[period]).toBeDefined()
      expect(DEMO_DASHBOARD[period].totalProducts).toBeGreaterThan(0)
      expect(DEMO_DASHBOARD[period].salesTotalAmount).toBeGreaterThanOrEqual(0)
    }
  })

  it('keeps every low-stock item at or below its minimum', () => {
    for (const p of DEMO_LOW_STOCK) {
      expect(p.availableStock).toBeLessThanOrEqual(p.minimumStock)
    }
  })

  it('lists recent transactions with reference numbers', () => {
    for (const trx of DEMO_RECENT) {
      expect(trx.referenceNumber).toMatch(/^(PO|SO|ADJ)-\d{4}-\d{4}$/)
    }
  })
})

describe('mock dashboard service', () => {
  const service = getDashboardService()

  it('returns deterministic summaries per period', async () => {
    for (const period of PERIODS) {
      const a = await service.getSummary({ period })
      const b = await service.getSummary({ period })
      expect(a).toEqual(b)
    }
  })

  it('returns fewer transactions for the today preset than for the full list', async () => {
    const today = await service.getRecentTransactions({ period: 'today' })
    const week = await service.getRecentTransactions({ period: 'last7' })
    expect(today.length).toBeLessThanOrEqual(week.length)
  })
})
