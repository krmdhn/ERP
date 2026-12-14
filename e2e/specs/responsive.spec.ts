import { test, expect } from '@playwright/test'
import { E2E_USERS } from '../fixtures/users'
import { loginAs } from '../fixtures/helpers'

const FE = 'http://localhost:5173'

const VIEWPORTS = [
  { name: '360px mobile',   width: 360,  height: 640  },
  { name: '390px iPhone',   width: 390,  height: 844  },
  { name: '768px tablet',   width: 768,  height: 1024 },
  { name: '1024px laptop',  width: 1024, height: 768  },
  { name: '1366px desktop', width: 1366, height: 768  },
]

const PAGES = [
  { path: '/dashboard',         name: 'Dashboard' },
  { path: '/master/products',   name: 'Products' },
  { path: '/inventory/stock',   name: 'Stock' },
  { path: '/purchases',         name: 'Purchases' },
  { path: '/sales',             name: 'Sales' },
  { path: '/reports/stock',     name: 'Stock Report' },
]

for (const vp of VIEWPORTS) {
  test.describe(`Viewport ${vp.name}`, () => {

    test.use({ viewport: { width: vp.width, height: vp.height } })

    test.beforeEach(async ({ page }) => {
      await loginAs(page, E2E_USERS.adminGudang)
    })

    for (const pg of PAGES) {
      test(`${pg.name} has no horizontal overflow at ${vp.name}`, async ({ page }) => {
        await page.goto(`${FE}${pg.path}`)
        await page.waitForLoadState('networkidle')

        // Check for horizontal overflow: document.body.scrollWidth > viewport.width
        const hasOverflow = await page.evaluate(
          ({ vpWidth }) => document.body.scrollWidth > vpWidth + 2,  // +2px tolerance
          { vpWidth: vp.width },
        )
        expect(hasOverflow).toBe(false)

        // Page must render some content (not blank)
        const bodyText = await page.textContent('body')
        expect(bodyText?.trim().length).toBeGreaterThan(10)
      })
    }

    test(`login page renders at ${vp.name}`, async ({ page }) => {
      // Logout first
      await page.request.post('http://localhost:8001/api/auth/logout')
      await page.goto(`${FE}/login`)
      await page.waitForLoadState('networkidle')

      // Login form must be visible
      await expect(page.getByLabel(/email/i)).toBeVisible({ timeout: 5_000 })
      await expect(page.getByLabel(/password/i)).toBeVisible({ timeout: 5_000 })

      // No horizontal overflow
      const hasOverflow = await page.evaluate(
        ({ vpWidth }) => document.body.scrollWidth > vpWidth + 2,
        { vpWidth: vp.width },
      )
      expect(hasOverflow).toBe(false)
    })

  })
}
