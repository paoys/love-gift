import { test, expect } from "@playwright/test";

// The Supabase env for the test server points at an unused local address,
// so the studio renders its sign-in screen without ever touching the real project.

test.describe("studio sign-in", () => {
  test("shows the sign-in experience and validates email and password", async ({ page }) => {
    await page.goto("/studio");
    await expect(page.getByRole("heading", { level: 2, name: "Sign in to your studio" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Make something")).toBeVisible();

    const email = page.getByLabel("Email address");
    const password = page.getByLabel("Password", { exact: true });
    const submit = page.getByRole("button", { name: "Sign in", exact: true });
    const google = page.getByRole("button", { name: "Continue with Google" });

    await expect(submit).toBeDisabled();
    await expect(google).toBeEnabled();

    await email.fill("not-an-email");
    await password.fill("secret-pass");
    await expect(submit).toBeDisabled();

    await email.fill("someone@example.com");
    await expect(submit).toBeEnabled();

    // Password visibility toggle.
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");

    // Submitting against the unreachable local test endpoint must fail gracefully (no real request leaves the machine).
    await submit.click();
    await expect(page.locator("#auth-msg")).not.toHaveText("", { timeout: 20_000 });
    await expect(page.locator("#auth-msg")).toHaveClass(/is-error/);
    await expect(submit).toBeEnabled();
  });

  test("can switch to account creation, enforce a longer password and switch back", async ({ page }) => {
    await page.goto("/studio");
    await page.getByRole("button", { name: "Create an account" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Create your studio" })).toBeVisible();

    const email = page.getByLabel("Email address");
    const password = page.getByLabel("Password", { exact: true });
    const submit = page.getByRole("button", { name: "Create account", exact: true });
    await expect(submit).toBeDisabled();

    await email.fill("someone@example.com");
    await password.fill("short");
    await expect(submit).toBeDisabled();
    await expect(page.locator("#auth-password-help")).toContainText("at least 8 characters");

    await password.fill("long-enough-1");
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.locator("#auth-msg")).not.toHaveText("", { timeout: 20_000 });
    await expect(page.locator("#auth-msg")).toHaveClass(/is-error/);

    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Sign in to your studio" })).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
  });
});

test.describe("studio inside an in-app browser", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0.0.0",
  });

  test("explains the Google caveat and can be dismissed", async ({ page }) => {
    await page.goto("/studio");
    const tip = page.getByRole("note");
    await expect(tip).toBeVisible({ timeout: 20_000 });
    await expect(tip).toContainText("in-app browser");
    await expect(tip).toContainText("Instagram");
    await expect(tip).toContainText("Google sign-in");
    await tip.getByRole("button", { name: "Got it" }).click();
    await expect(tip).toHaveCount(0);
  });
});
