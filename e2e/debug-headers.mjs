import { chromium } from "@playwright/test";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // Track Set-Cookie headers from login
  page.on("response", async r => {
    const url = r.url();
    if (url.includes("auth/login") || url.includes("sanctum")) {
      const h = r.headers();
      console.log(`${r.status()} ${url}`);
      if (h["set-cookie"]) console.log("  SET-COOKIE:", h["set-cookie"].substring(0, 200));
      else console.log("  (no Set-Cookie)");
    }
  });

  await page.goto("http://localhost:5173/login");
  await page.locator("input[name=email]").fill("admingudang@e2e.test");
  await page.locator("input[name=password]").fill("E2eTest@123");

  // Click and wait for login response
  const [loginResp] = await Promise.all([
    page.waitForResponse(r => r.url().includes("auth/login"), { timeout: 10000 }),
    page.getByRole("button", { name: /masuk/i }).click(),
  ]);

  console.log("Login response status:", loginResp.status());
  const loginHeaders = loginResp.headers();
  console.log("Login Set-Cookie:", loginHeaders["set-cookie"] || "(none)");

  // Check all cookies
  const cookies = await ctx.cookies("http://localhost:5173");
  console.log("Cookies (5173):", JSON.stringify(cookies.map(c => `${c.name}=${c.value.substring(0,30)}...`)));

  // Wait for page
  try { await page.waitForURL(/dashboard/, { timeout: 10000 }); } catch(e) {}
  console.log("URL:", page.url());

  // Try /auth/me via browser
  const result = await page.evaluate(async () => {
    const r = await fetch("/api/auth/me", { credentials: "include" });
    return { status: r.status, body: await r.text() };
  });
  console.log("/auth/me browser fetch:", result.status, result.body.substring(0, 100));

  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
