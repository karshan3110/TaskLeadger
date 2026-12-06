import { expect, test } from "@playwright/test";

test.describe("Milestone 2: Complete Organization Management E2E", () => {
  test("Admin provisions org hierarchy -> Manager & Employee verify -> Admin deactivates Employee & revokes session", async ({
    browser,
  }) => {
    const ts = Date.now();
    const shortId = String(ts).slice(-5);
    const deptCode = `D${shortId}`;
    const deptName = `Dept ${shortId}`;
    const teamCode = `T${shortId}`;
    const teamName = `Team ${shortId}`;
    const mgrEmail = `e2e-mgr-${shortId}@taskledger.dev`;
    const empEmail = `e2e-emp-${shortId}@taskledger.dev`;
    const projName = `E2E Project ${shortId}`;
    const pass = "E2EPass@2026!";

    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();

    // 1. Admin logs in
    await adminPage.goto("/login");
    await adminPage.getByLabel("Work Email").fill("admin@taskledger.dev");
    await adminPage.getByLabel("Password").fill("TaskLedger@2026!");
    await adminPage.getByRole("button", { name: "Sign in" }).click();
    await expect(adminPage).toHaveURL(/\/admin$/);

    // 2. Admin creates a department
    await adminPage.getByRole("link", { name: "Departments" }).click();
    await expect(adminPage).toHaveURL(/\/admin\/departments$/);
    await adminPage.getByPlaceholder("Code (e.g. PRD)").fill(deptCode);
    await adminPage.getByPlaceholder("Department Name").fill(deptName);
    await adminPage.getByRole("button", { name: "Create Department" }).click();
    await expect(adminPage.getByText(deptName, { exact: true })).toBeVisible();

    // 3. Admin creates a manager account
    await adminPage.getByRole("link", { name: "Users" }).click();
    await expect(adminPage).toHaveURL(/\/admin\/users$/);
    await adminPage.getByRole("button", { name: "Create User" }).click();
    await adminPage.getByPlaceholder("TL-EMP-010").fill(`MGR${shortId}`);
    await adminPage.getByPlaceholder("Jane Doe").fill(`Manager ${shortId}`);
    await adminPage.getByPlaceholder("jane@taskledger.dev").fill(mgrEmail);
    await adminPage.getByPlaceholder("Min 8 characters").fill(pass);
    await adminPage.getByLabel("New user role").selectOption("MANAGER");
    await adminPage
      .getByLabel("Department", { exact: true })
      .selectOption({ label: deptName });
    await adminPage.getByRole("button", { name: "Create Account" }).click();
    await expect(adminPage.getByText(mgrEmail, { exact: true })).toBeVisible();

    // 4. Admin creates an employee account
    await adminPage.getByRole("button", { name: "Create User" }).click();
    await adminPage.getByPlaceholder("TL-EMP-010").fill(`EMP${shortId}`);
    await adminPage.getByPlaceholder("Jane Doe").fill(`Employee ${shortId}`);
    await adminPage.getByPlaceholder("jane@taskledger.dev").fill(empEmail);
    await adminPage.getByPlaceholder("Min 8 characters").fill(pass);
    await adminPage.getByLabel("New user role").selectOption("EMPLOYEE");
    await adminPage
      .getByLabel("Department", { exact: true })
      .selectOption({ label: deptName });
    await adminPage
      .getByLabel("Reporting Manager")
      .selectOption({ label: `Manager ${shortId}` });
    await adminPage.getByRole("button", { name: "Create Account" }).click();
    await expect(adminPage.getByText(empEmail, { exact: true })).toBeVisible();

    // 5 & 6. Admin creates a team and assigns manager & employee
    await adminPage.getByRole("link", { name: "Teams" }).click();
    await expect(adminPage).toHaveURL(/\/admin\/teams$/);
    await adminPage.getByPlaceholder("Code (PLAT)").fill(teamCode);
    await adminPage.getByPlaceholder("Team Name").fill(teamName);
    await adminPage.getByLabel("Department").selectOption({ label: deptName });
    await adminPage.getByRole("button", { name: "Create Team" }).click();
    await expect(adminPage.getByText(teamName)).toBeVisible();

    await adminPage
      .getByLabel(`Select user for ${teamName}`)
      .selectOption({ label: `Manager ${shortId} (MANAGER)` });
    await adminPage
      .getByLabel(`Select role for ${teamName}`)
      .selectOption("MANAGER");
    await adminPage
      .locator("div")
      .filter({ hasText: teamName })
      .getByRole("button", { name: "Assign" })
      .first()
      .click();
    await expect(adminPage.getByText(mgrEmail)).toBeVisible();

    await adminPage
      .getByLabel(`Select user for ${teamName}`)
      .selectOption({ label: `Employee ${shortId} (EMPLOYEE)` });
    await adminPage
      .getByLabel(`Select role for ${teamName}`)
      .selectOption("MEMBER");
    await adminPage
      .locator("div")
      .filter({ hasText: teamName })
      .getByRole("button", { name: "Assign" })
      .first()
      .click();
    await expect(adminPage.getByText(empEmail)).toBeVisible();

    // 7. Admin creates a project
    await adminPage.getByRole("link", { name: "Projects" }).click();
    await expect(adminPage).toHaveURL(/\/admin\/projects$/);
    await adminPage.getByPlaceholder("Project Name").fill(projName);
    await adminPage.getByLabel("Team").selectOption({ label: teamName });
    await adminPage.getByRole("button", { name: "Create Project" }).click();
    await expect(adminPage.getByText(projName, { exact: true })).toBeVisible();

    // 8 & 9. Manager logs in and views authorized team & project
    const mgrCtx = await browser.newContext();
    const mgrPage = await mgrCtx.newPage();
    await mgrPage.goto("/login");
    await mgrPage.getByLabel("Work Email").fill(mgrEmail);
    await mgrPage.getByLabel("Password").fill(pass);
    await mgrPage.getByRole("button", { name: "Sign in" }).click();
    await expect(mgrPage).toHaveURL(/\/manager$/);
    await expect(mgrPage.getByText(teamName)).toBeVisible();
    await mgrPage.getByRole("link", { name: "Projects" }).click();
    await expect(mgrPage.getByText(projName, { exact: true })).toBeVisible();

    // 10 & 11. Employee logs in and views department, team & reporting manager
    const empCtx = await browser.newContext();
    const empPage = await empCtx.newPage();
    await empPage.goto("/login");
    await empPage.getByLabel("Work Email").fill(empEmail);
    await empPage.getByLabel("Password").fill(pass);
    await empPage.getByRole("button", { name: "Sign in" }).click();
    await expect(empPage).toHaveURL(/\/employee$/);
    await expect(empPage.getByText(`Manager ${shortId}`)).toBeVisible();
    await expect(empPage.getByText(teamName)).toBeVisible();
    await expect(empPage.getByText(projName)).toBeVisible();

    // 12. Admin deactivates employee
    await adminPage.getByRole("link", { name: "Users" }).click();
    await adminPage
      .getByPlaceholder("Search by ID, name, email, or designation...")
      .fill(empEmail);
    adminPage.once("dialog", (dialog) => dialog.accept());
    await adminPage.getByRole("button", { name: "Deactivate" }).click();

    // 13 & 14. Employee's existing session is revoked & cannot access protected resources
    await empPage.reload();
    await expect(empPage).toHaveURL(/\/login$/);

    await adminCtx.close();
    await mgrCtx.close();
    await empCtx.close();
  });
});
