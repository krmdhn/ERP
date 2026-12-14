import { chromium } from "@playwright/test";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // Intercept to check response headers
  page.on("response", async r => {
    const url = r.url();
    if (url.includes("auth/login") || url.includes("auth/me") || url.includes("csrf-cookie")) {
      const headers = r.headers();
      const setCookie = headers["set-cookie"] || "(none)";
      console.log(`${r.status()} ${url.split("/api/")[1] || url}`);
      if (setCookie !== "(none)") console.log("  Set-Cookie:", setCookie.substring(0, 120));
    }
  });

  // 1. CSRF
  await page.request.get("http://localhost:8001/api/sanctum/csrf-cookie");
  
  // 2. Navigate to login
  await page.goto("http://localhost:5173/login");
  await page.locator("input[name=email]").fill("admingudang@e2e.test");
  await page.locator("input[name=password]").fill("E2eTest@123");
  await page.getByRole("button", { name: /masuk/i }).click();

  try {
    await page.waitForURL("http://localhost:5173/dashboard", { timeout: 15000 });
    console.log("Logged in:", page.url());
  } catch(e) {
    console.log("Login failed:", page.url());
  }

  // 3. Show cookies
  const cookies = await ctx.cookies("http://localhost:8001");
  console.log("Cookies for 8001:", cookies.map(c => `${c.name} sameSite=${c.sameSite} httpOnly=${c.httpOnly} secure=${c.secure}`).join("\n  "));

  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
