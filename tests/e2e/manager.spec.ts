import { expect, test } from "@playwright/test";

test.describe("Manager Dashboard & Authorization", () => {
  test("MANAGER page renders all metrics, mobile drawer, and blocks unauthorized routes", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/login");
    await page.getByLabel("Work Email").fill("manager@taskledger.dev");
    await page.getByLabel("Password").fill("TaskLedger@2026!");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/manager$/);
    await expect(
      page.getByRole("heading", { name: "Manager Overview" })
    ).toBeVisible();

    for (const label of [
      "Managed Teams",
      "Assigned Tasks",
      "Active Tasks",
      "Pending Reviews",
      "Blocked Tasks",
      "Completed Tasks",
    ]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }

    // Mobile responsive navigation check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(
      page.getByRole("button", { name: "Close navigation" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Close navigation" }).click();

    // Cross-role guards
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/manager$/);
    await page.goto("/employee");
    await expect(page).toHaveURL(/\/manager$/);

    expect(errors).toEqual([]);
  });
});
