import { test, expect, type Page } from "@playwright/test";

const DEMO_PATH = "/g/demo-7Kq2xP9mVa";

async function pressCode(page: Page, code: string) {
  const keypad = page.getByRole("group", { name: "Passcode keypad" });
  for (const digit of code) await keypad.getByRole("button", { name: digit, exact: true }).click();
}

test.describe("demo gift", () => {
  test("opens with the lock screen, rejects a wrong code and unlocks with 1402", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}$`));

    // Lock screen with themed passcode UI.
    await expect(page.getByTestId("lock-screen")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "A gift for you" })).toBeVisible();
    await expect(page.locator(".lock-dot")).toHaveCount(4);
    await expect(page.locator(".lock-hint")).toContainText("The day we met");

    // Keypad fits inside the viewport on every project.
    const keypad = page.getByRole("group", { name: "Passcode keypad" });
    const box = await keypad.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width + 1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height + 1);

    // Wait for hydration, then enter a wrong code; it should show an inline error and clear itself.
    await expect(page.locator('[data-testid="lock-screen"][data-ready="true"]')).toBeVisible();
    await pressCode(page, "1234");
    await expect(page.locator(".lock-error")).toHaveAttribute("role", "alert");
    await expect(page.locator(".lock-error")).toContainText("didn’t open it");
    await expect(page.getByTestId("lock-screen")).toBeVisible();

    // Wait until the keypad accepts input again, then enter the right code.
    await expect(keypad.getByRole("button", { name: "1", exact: true })).toBeEnabled();
    await pressCode(page, "1402");

    // The gift: hero, letter, countdown, songs and finale.
    const gift = page.locator("main.gift");
    await expect(gift).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Happy anniversary, my love" })).toBeVisible();
    await expect(page.getByTestId("lock-screen")).toHaveCount(0);
    await expect(page.locator(".ambient--petals")).toBeAttached();

    await expect(page.getByText("My dearest,")).toBeAttached();
    await expect(page.locator(".letter-signoff")).toContainText("Always yours");
    await expect(page.locator(".countdown-value").first()).not.toHaveText("--", { timeout: 5000 });
    await expect(page.locator(".countdown-value")).toHaveCount(4);
    await expect(page.getByRole("heading", { level: 2, name: "Our Top Songs" })).toBeAttached();
    await expect(page.locator(".song-card")).toHaveCount(3);
    await expect(page.locator(".finale-line")).toContainText("Here's to all our tomorrows.");

    // The restart pill stays hidden on the cover, then fades in once the story begins.
    const restart = page.getByRole("button", { name: "Go to the start" });
    await expect(restart).toBeHidden();
    await page.locator(".letter").scrollIntoViewIfNeeded();
    await expect(restart).toBeVisible();
    await restart.click();
    await expect(page.getByTestId("lock-screen")).toBeVisible();
    await expect(page.locator(".lock-dot")).toHaveCount(4);
  });

  test("keyboard can enter the code on desktop browsers", async ({ page, isMobile }) => {
    test.skip(isMobile, "physical keyboard is a desktop scenario");
    await page.goto(DEMO_PATH);
    await expect(page.locator('[data-testid="lock-screen"][data-ready="true"]')).toBeVisible();
    await page.keyboard.type("1402");
    await expect(page.getByRole("heading", { level: 1, name: "Happy anniversary, my love" })).toBeVisible();
  });

  test("gift content never overflows horizontally", async ({ page }) => {
    await page.goto(DEMO_PATH);
    await expect(page.locator('[data-testid="lock-screen"][data-ready="true"]')).toBeVisible();
    await pressCode(page, "1402");
    await expect(page.locator("main.gift")).toBeVisible();

    const sections = page.locator("main.gift section");
    const count = await sections.count();
    expect(count).toBeGreaterThanOrEqual(5);
    for (let i = 0; i < count; i++) {
      await sections.nth(i).scrollIntoViewIfNeeded();
      const metrics = await page.evaluate(() => {
        const root = document.documentElement;
        const gift = document.querySelector("main.gift") as HTMLElement;
        return {
          docScroll: root.scrollWidth,
          inner: window.innerWidth,
          giftScroll: gift.scrollWidth,
          giftClient: gift.clientWidth,
        };
      });
      expect(metrics.docScroll, `document overflow in section ${i}`).toBeLessThanOrEqual(metrics.inner + 1);
      expect(metrics.giftScroll, `gift overflow in section ${i}`).toBeLessThanOrEqual(metrics.giftClient + 1);
    }
  });

  test("embed route reuses the gift and allows framing", async ({ page, request }) => {
    const response = await request.get("/embed/demo-7Kq2xP9mVa");
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-security-policy"]).toContain("frame-ancestors *");

    await page.goto("/embed/demo-7Kq2xP9mVa");
    await expect(page.locator('[data-testid="lock-screen"][data-ready="true"]')).toBeVisible();
    await pressCode(page, "1402");
    await expect(page.locator("main.gift.gift--embed")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Happy anniversary, my love" })).toBeVisible();
  });
});
