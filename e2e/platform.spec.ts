import { test, expect } from "@playwright/test";

test.describe("platform pages", () => {
  test("serves the PWA manifest and generated icons", async ({ request }) => {
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBe(true);
    const data = await manifest.json();
    expect(data.name).toBe("Love Gift Studio");
    expect(data.start_url).toBe("/studio");
    expect(data.display).toBe("standalone");
    expect(data.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));

    for (const path of ["/icons/192", "/icons/512", "/icon", "/apple-icon"]) {
      const icon = await request.get(path);
      expect(icon.ok(), `${path} should respond 200`).toBe(true);
      expect(icon.headers()["content-type"]).toContain("image/png");
      expect((await icon.body()).byteLength).toBeGreaterThan(200);
    }
    const missing = await request.get("/icons/123");
    expect(missing.status()).toBe(404);

    const sw = await request.get("/sw.js");
    expect(sw.ok()).toBe(true);
    expect(await sw.text()).toContain("love-gift-v1");
  });

  test("offline fallback page explains what happened", async ({ page }) => {
    await page.goto("/offline");
    await expect(page.getByRole("heading", { name: "You’re offline" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Try again" })).toHaveAttribute("href", "/studio");
  });

  test("unknown gift slugs show the friendly not-found page", async ({ page }) => {
    const response = await page.goto("/g/this-gift-does-not-exist-xyz");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "This gift isn’t here" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Make your own gift" })).toHaveAttribute("href", "/studio");
  });

  test("the perf HUD appears only with ?perf=1", async ({ page }) => {
    await page.goto("/offline");
    await expect(page.locator(".perf-hud")).toHaveCount(0);
    await page.goto("/offline?perf=1");
    await expect(page.locator(".perf-hud")).toBeVisible();
  });
});
