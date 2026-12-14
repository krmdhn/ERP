import { chromium } from "@playwright/test";

(async () => {
  const b = await chromium.launch({ headless: true });
  const ctx = await b.newContext();
  const p = await ctx.newPage();

  // CSRF first
  const c = await ctx.request.get("http://localhost:5173/sanctum/csrf-cookie");
  console.log("CSRF:", c.status());

  // Extract XSRF token
  const cookies = await ctx.cookies("http://localhost:5173");
  const xsrf = cookies.find(c => c.name === "XSRF-TOKEN")?.value ?? "";
  console.log("XSRF (first 30):", xsrf.substring(0, 30));

  // Login directly via page request (includes cookies from browser context)
  const login = await ctx.request.post("http://localhost:5173/api/auth/login", {
    headers: {
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": decodeURIComponent(xsrf),
    },
    data: { email: "admingudang@e2e.test", password: "E2eTest@123" },
  });
  console.log("Login status:", login.status());
  const body = await login.json();
  console.log("Login body:", JSON.stringify(body).substring(0, 200));

  await b.close();
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
