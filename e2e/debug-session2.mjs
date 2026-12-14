import { chromium } from "@playwright/test";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx     = await browser.newContext();
  const page    = await ctx.newPage();

  // Intercept network to log /auth/me
  page.on("response", r => {
    if (r.url().includes("/auth/me") || r.url().includes("auth/login")) {
      console.log("RESPONSE:", r.status(), r.url());
    }
  });

  page.on("console", msg => {
    if (msg.type() === "error") console.log("CONSOLE ERR:", msg.text());
  });

  // Login
  await page.goto("http://localhost:5173/login");
  await page.locator("input[name=email]").fill("admingudang@e2e.test");
  await page.locator("input[name=password]").fill("E2eTest@123");
  await page.getByRole("button", { name: /masuk/i }).click();
  
  try {
    await page.waitForURL("http://localhost:5173/dashboard", { timeout: 15000 });
    console.log("Login OK");
  } catch(e) {
    console.log("Login failed:", page.url());
    await browser.close(); process.exit(1);
  }

  // Test /auth/me via browser fetch (same cookies as page)
  const meResult = await page.evaluate(async () => {
    const r = await fetch("http://localhost:8001/api/auth/me", { credentials: "include" });
    return { status: r.status, text: await r.text() };
  });
  console.log("Browser fetch /auth/me:", meResult.status, meResult.text.substring(0, 100));

  // Reload
  await page.reload({ waitUntil: "networkidle" });
  console.log("After reload:", page.url());

  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
