import { chromium } from "@playwright/test";

const page_url = "http://localhost:5173";
const api_url  = "http://localhost:8001";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx     = await browser.newContext();
  const page    = await ctx.newPage();

  // 1. Login
  await page.goto(page_url + "/login");
  await page.locator("input[name=email]").fill("admingudang@e2e.test");
  await page.locator("input[name=password]").fill("E2eTest@123");
  await page.getByRole("button", { name: /masuk/i }).click();
  await page.waitForURL(page_url + "/dashboard", { timeout: 15000 });
  console.log("Login OK — URL:", page.url());

  // 2. Show cookies
  const cookies = await ctx.cookies();
  console.log("Cookies:", cookies.map(c => `${c.name}=${c.value.substring(0,20)}...`).join(", "));

  // 3. Direct /auth/me call (same context)
  const me = await page.request.get(api_url + "/api/auth/me");
  console.log("/auth/me status:", me.status());

  // 4. Reload page
  await page.reload({ waitUntil: "networkidle" });
  console.log("After reload URL:", page.url());

  // 5. Check /auth/me again
  const me2 = await page.request.get(api_url + "/api/auth/me");
  console.log("/auth/me after reload:", me2.status());

  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
