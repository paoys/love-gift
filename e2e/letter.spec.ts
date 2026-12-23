import { test, expect } from "@playwright/test";

// Run this file without reduced-motion emulation so the skip control is active.
test.use({ reducedMotion: "no-preference" });

test("the letter types itself out and “Show all” reveals it instantly", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/g/demo-7Kq2xP9mVa");
  await expect(page.locator('[data-testid="lock-screen"][data-ready="true"]')).toBeVisible();
  const keypad = page.getByRole("group", { name: "Passcode keypad" });
  for (const digit of "1402") await keypad.getByRole("button", { name: digit, exact: true }).click();

  // Wait for the petal bloom to pass and reveal the hero.
  await expect(page.getByRole("heading", { level: 1, name: "Happy anniversary, my love" })).toBeVisible({ timeout: 25_000 });
  await page.locator(".letter").scrollIntoViewIfNeeded();

  const skip = page.getByRole("button", { name: /Show all/i });
  await expect(skip).toBeVisible();
  // Not everything is revealed yet while typing.
  await expect(page.locator(".letter-signoff")).toHaveCount(0);
  await skip.click();
  await expect(skip).toHaveCount(0);
  await expect(page.locator(".letter-signoff")).toContainText("Always yours");
  await expect(page.getByText("Another year, and you are still my favorite part of every day.")).toBeVisible();
});
