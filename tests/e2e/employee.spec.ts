import { expect, test } from "@playwright/test";

test.describe("Employee Dashboard & Authorization", () => {
  test("EMPLOYEE page renders organizational hierarchy and blocks unauthorized routes", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/login");
    await page.getByLabel("Work Email").fill("employee@taskledger.dev");
    await page.getByLabel("Password").fill("TaskLedger@2026!");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/employee$/);
    await expect(
      page.getByRole("heading", { name: "Employee Overview" })
    ).toBeVisible();

    for (const label of [
      "Assigned Department",
      "Reporting Manager",
      "Employee ID & Designation",
      "Assigned Teams",
      "Authorized Projects",
    ]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/employee$/);
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/employee$/);

    expect(errors).toEqual([]);
  });
});
