import { expect, test } from "@playwright/test";

test.describe("Admin Dashboard & Authorization", () => {
  test("ADMIN page renders all metrics, interactive shell controls, role guards, and logout", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/login");
    await page.getByLabel("Work Email").fill("admin@taskledger.dev");
    await page.getByLabel("Password").fill("TaskLedger@2026!");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(
      page.getByRole("heading", { name: "Admin Overview" })
    ).toBeVisible();

    // Verify real DB cards & policy badge
    await expect(page.getByText("Policy v1")).toBeVisible();
    for (const label of [
      "Active Employees",
      "Active Managers",
      "Active Projects",
      "Active Tasks",
      "Pending Reviews",
      "Completed Tasks",
    ]) {
      await expect(page.getByText(label)).toBeVisible();
    }
    await expect(page.getByText("Recent Audit Activity")).toBeVisible();

    // Interactive shell controls: theme toggle, notifications, sidebar collapse
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Toggle theme" }).click();

    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByText("You are all caught up.")).toBeVisible();

    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(
      page.getByRole("button", { name: "Expand sidebar" })
    ).toBeVisible();

    // Cross-role guards
    await page.goto("/employee");
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/admin$/);

    // Logout
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);

    expect(errors).toEqual([]);
  });
});
