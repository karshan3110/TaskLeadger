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

    await expect(page.getByText("Policy v1")).toBeVisible();
    for (const label of [
      "Total Employees",
      "Total Managers",
      "Active Users",
      "Inactive Users",
      "Departments",
      "Teams",
      "Active Projects",
    ]) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByText("Recent Audit Activity")).toBeVisible();

    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Toggle theme" }).click();

    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByText("You are all caught up.")).toBeVisible();

    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(
      page.getByRole("button", { name: "Expand sidebar" })
    ).toBeVisible();

    await page.goto("/employee");
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);

    expect(errors).toEqual([]);
  });
});
