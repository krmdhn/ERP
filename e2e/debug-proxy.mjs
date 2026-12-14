import { chromium } from "@playwright/test";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  page.on("response", async r => {
    const url = r.url();
    if (url.includes("/api/auth") || url.includes("/sanctum")) {
      console.log(`${r.status()} ${url}`);
    }
  });

  await page.goto("http://localhost:5173/login");
  await page.locator("input[name=email]").fill("admingudang@e2e.test");
  await page.locator("input[name=password]").fill("E2eTest@123");
  await page.getByRole("button", { name: /masuk/i }).click();

  try {
    await page.waitForURL("http://localhost:5173/dashboard", { timeout: 15000 });
    console.log("Dashboard reached:", page.url());
  } catch(e) {
    console.log("Still at:", page.url());
  }

  await page.reload({ waitUntil: "networkidle" });
  console.log("After reload:", page.url());

  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
