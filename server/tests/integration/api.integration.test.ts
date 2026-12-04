import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Role } from "@prisma/client";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

const app = createApp();

describe("Express API Integration (Supertest)", () => {
  const ts = Date.now();
  let orgAId = "";
  let orgBId = "";
  const adminEmail = `sup-admin-${ts}@test.dev`;
  const managerEmail = `sup-mgr-${ts}@test.dev`;
  const employeeEmail = `sup-emp-${ts}@test.dev`;
  const inactiveEmail = `sup-inact-${ts}@test.dev`;
  const testPass = "SuperTest@2026!";

  beforeAll(async () => {
    const passwordHash = await hashPassword(testPass);
    const [orgA, orgB] = await Promise.all([
      prisma.organization.create({
        data: { name: `Sup Org A ${ts}`, slug: `sup-a-${ts}` },
      }),
      prisma.organization.create({
        data: { name: `Sup Org B ${ts}`, slug: `sup-b-${ts}` },
      }),
    ]);
    orgAId = orgA.id;
    orgBId = orgB.id;

    await Promise.all([
      prisma.user.create({
        data: {
          organizationId: orgAId,
          email: adminEmail,
          name: "Sup Admin",
          passwordHash,
          role: Role.ADMIN,
        },
      }),
      prisma.user.create({
        data: {
          organizationId: orgAId,
          email: managerEmail,
          name: "Sup Manager",
          passwordHash,
          role: Role.MANAGER,
        },
      }),
      prisma.user.create({
        data: {
          organizationId: orgAId,
          email: employeeEmail,
          name: "Sup Employee",
          passwordHash,
          role: Role.EMPLOYEE,
        },
      }),
      prisma.user.create({
        data: {
          organizationId: orgBId,
          email: inactiveEmail,
          name: "Sup Inactive",
          passwordHash,
          role: Role.EMPLOYEE,
          isActive: false,
        },
      }),
    ]);
  });

  afterAll(async () => {
    for (const oid of [orgAId, orgBId]) {
      await prisma.userSession.deleteMany({ where: { organizationId: oid } });
      await prisma.auditLog.deleteMany({ where: { organizationId: oid } });
      await prisma.user.deleteMany({ where: { organizationId: oid } });
      await prisma.organization.delete({ where: { id: oid } });
    }
    await prisma.$disconnect();
  });

  it("GET /api/v1/health returns ok and connected database", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.database).toBe("connected");
  });

  it("rejects unauthenticated requests to protected endpoints", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });

  it("rejects invalid credentials and inactive accounts", async () => {
    const badPass = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: adminEmail, password: "WrongPassword" });
    expect(badPass.status).toBe(401);

    const inactive = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: inactiveEmail, password: testPass });
    expect(inactive.status).toBe(401);
  });

  it("enforces role-based API access, session persistence, and revocation", async () => {
    const agent = request.agent(app);

    const loginRes = await agent
      .post("/api/v1/auth/login")
      .send({ email: employeeEmail, password: testPass });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.role).toBe(Role.EMPLOYEE);
    expect(loginRes.headers["set-cookie"]?.[0]).toContain("HttpOnly");

    // Employee can access employee dashboard
    const empDash = await agent.get("/api/v1/dashboard/employee");
    expect(empDash.status).toBe(200);

    // Employee is forbidden from admin & manager dashboards
    const adminDash = await agent.get("/api/v1/dashboard/admin");
    expect(adminDash.status).toBe(403);
    const mgrDash = await agent.get("/api/v1/dashboard/manager");
    expect(mgrDash.status).toBe(403);

    // Revoke all sessions
    const revokeRes = await agent.post("/api/v1/auth/revoke-all");
    expect(revokeRes.status).toBe(200);

    const afterRevoke = await agent.get("/api/v1/auth/me");
    expect(afterRevoke.status).toBe(401);
  });
});
