import { describe, expect, it } from 'vitest'
import { getDashboardService } from '@/services/dashboardService'
import { DEMO_DASHBOARD, DEMO_LOW_STOCK, DEMO_MARKET_STOCK, DEMO_RECENT } from '@/mocks/dashboard'
import type { DashboardLocation, DashboardPeriod, GudangSummary } from '@/types/dashboard'

const PERIODS: DashboardPeriod[]  = ['today', 'last7', 'last30', 'custom']
const LOCATIONS: DashboardLocation[] = ['gudang', 'pasar']

describe('dashboard mock data (deterministic)', () => {
  it('defines a summary for every period + location combo', () => {
    for (const loc of LOCATIONS) {
      for (const period of PERIODS) {
        const s = DEMO_DASHBOARD[loc][period]
        expect(s).toBeDefined()
        expect(s.location).toBe(loc)
      }
    }
  })

  it('gudang summary has totalProducts > 0', () => {
    for (const period of PERIODS) {
      const s = DEMO_DASHBOARD.gudang[period] as GudangSummary
      expect(s.totalProducts).toBeGreaterThan(0)
    }
  })

  it('pasar summary has totalMarketStock >= 0', () => {
    for (const period of PERIODS) {
      const s = DEMO_DASHBOARD.pasar[period] as import('@/types/dashboard').PasarSummary
      expect(s.totalMarketStock).toBeGreaterThanOrEqual(0)
    }
  })

  it('keeps every low-stock item at or below its minimum', () => {
    for (const p of DEMO_LOW_STOCK) {
      expect(p.availableStock).toBeLessThanOrEqual(p.minimumStock)
    }
  })

  it('recent transactions each have a referenceNumber', () => {
    for (const trx of DEMO_RECENT) {
      expect(trx.referenceNumber).toBeTruthy()
    }
  })

  it('market stock rows have positive marketStock', () => {
    for (const row of DEMO_MARKET_STOCK) {
      expect(row.marketStock).toBeGreaterThan(0)
    }
  })
})

describe('mock dashboard service', () => {
  const service = getDashboardService()

  it('returns deterministic summaries per period + location', async () => {
    for (const loc of LOCATIONS) {
      for (const period of PERIODS) {
        const a = await service.getSummary({ period, location: loc })
        const b = await service.getSummary({ period, location: loc })
        expect(a).toEqual(b)
      }
    }
  })

  it('filters recent transactions by location', async () => {
    const gudang = await service.getRecentTransactions({ period: 'last7', location: 'gudang' })
    const pasar  = await service.getRecentTransactions({ period: 'last7', location: 'pasar' })
    expect(gudang.every((t) => t.location !== 'pasar')).toBe(true)
    expect(pasar.every((t)  => t.location === 'pasar')).toBe(true)
  })

  it('getMarketStock returns rows with marketStock > 0', async () => {
    const rows = await service.getMarketStock()
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) expect(r.marketStock).toBeGreaterThan(0)
  })
})
