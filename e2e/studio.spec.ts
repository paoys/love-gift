import { test, expect } from "@playwright/test";

// The Supabase env for the test server points at an unused local address,
// so the studio renders its sign-in screen without ever touching the real project.

test.describe("studio sign-in", () => {
  test("shows the sign-in experience and validates the email field", async ({ page }) => {
    await page.goto("/studio");
    await expect(page.getByRole("heading", { level: 2, name: "Sign in to your studio" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Make something")).toBeVisible();

    const email = page.getByLabel("Email address");
    const submit = page.getByRole("button", { name: /Email me a sign-in link/i });
    await expect(submit).toBeDisabled();

    await email.fill("not-an-email");
    await expect(submit).toBeDisabled();

    await email.fill("someone@example.com");
    await expect(submit).toBeEnabled();

    // Submitting against the unreachable local test endpoint must fail gracefully (no real request leaves the machine).
    await submit.click();
    await expect(page.locator("#auth-msg")).not.toHaveText("", { timeout: 20_000 });
    await expect(page.locator("#auth-msg")).toHaveClass(/is-error/);
    await expect(submit).toBeEnabled();
  });
});

test.describe("studio inside an in-app browser", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0.0.0",
  });

  test("explains the sign-in caveat and can be dismissed", async ({ page }) => {
    await page.goto("/studio");
    const tip = page.getByRole("note");
    await expect(tip).toBeVisible({ timeout: 20_000 });
    await expect(tip).toContainText("in-app browser");
    await expect(tip).toContainText("Instagram");
    await tip.getByRole("button", { name: "Got it" }).click();
    await expect(tip).toHaveCount(0);
  });
});
