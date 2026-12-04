import { expect, test } from "@playwright/test";

test.describe("Login & Session Management", () => {
  test("renders login page cleanly with no console errors and rejects invalid/inactive accounts", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("TaskLedger")).toBeVisible();
    await expect(page.getByText("Assign. Execute. Verify. Reward.")).toBeVisible();

    // Client-side validation for empty submit
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter a valid work email")).toBeVisible();

    // Invalid password
    await page.getByLabel("Work Email").fill("admin@taskledger.dev");
    await page.getByLabel("Password").fill("WrongPassword123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(
      page.getByText("Invalid credentials or inactive account.")
    ).toBeVisible();

    // Inactive account
    await page.getByLabel("Work Email").fill("inactive@taskledger.dev");
    await page.getByLabel("Password").fill("TaskLedger@2026!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(
      page.getByText("Invalid credentials or inactive account.")
    ).toBeVisible();

    expect(errors).toEqual([]);
  });
});
