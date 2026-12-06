import request from "supertest";
import { afterAll, beforeAll, describe, it } from "vitest";
import pkg from "@prisma/client";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

const { Role } = pkg;
const app = createApp();

describe("Milestone 2: Organization Management API (Supertest)", () => {
  const ts = Date.now();
  const pass = "Milestone2@2026!";
  let orgAId = "";
  let orgBId = "";
  const adminAEmail = `m2-adm-a-${ts}@test.dev`;
  const adminBEmail = `m2-adm-b-${ts}@test.dev`;

  beforeAll(async () => {
    const passwordHash = await hashPassword(pass);
    const [orgA, orgB] = await Promise.all([
      prisma.organization.create({
        data: { name: `M2 Org A ${ts}`, slug: `m2-org-a-${ts}` },
      }),
      prisma.organization.create({
        data: { name: `M2 Org B ${ts}`, slug: `m2-org-b-${ts}` },
      }),
    ]);
    orgAId = orgA.id;
    orgBId = orgB.id;

    await Promise.all([
      prisma.user.create({
        data: {
          organizationId: orgAId,
          employeeCode: `ADM-A-${ts}`,
          email: adminAEmail,
          name: "Admin A",
          passwordHash,
          role: Role.ADMIN,
        },
      }),
      prisma.user.create({
        data: {
          organizationId: orgBId,
          employeeCode: `ADM-B-${ts}`,
          email: adminBEmail,
          name: "Admin B",
          passwordHash,
          role: Role.ADMIN,
        },
      }),
    ]);
  });

  afterAll(async () => {
    for (const oid of [orgAId, orgBId]) {
      await prisma.userSession.deleteMany({ where: { organizationId: oid } });
      await prisma.auditLog.deleteMany({ where: { organizationId: oid } });
      await prisma.project.deleteMany({ where: { organizationId: oid } });
      await prisma.team.deleteMany({ where: { organizationId: oid } });
      await prisma.department.deleteMany({ where: { organizationId: oid } });
      await prisma.user.deleteMany({ where: { organizationId: oid } });
      await prisma.organization.delete({ where: { id: oid } });
    }
    await prisma.$disconnect();
  });

  it("handles full org lifecycle, hierarchy validation, last-admin protection, and cross-org isolation", async () => {
    const adminA = request.agent(app);
    await adminA
      .post("/api/v1/auth/login")
      .send({ email: adminAEmail, password: pass })
      .expect(200);

    // Last active admin protection
    const meRes = await adminA.get("/api/v1/auth/me").expect(200);
    const adminAId = meRes.body.user.id as string;
    await adminA.post(`/api/v1/users/${adminAId}/deactivate`).expect(400);

    // Create department
    const deptRes = await adminA
      .post("/api/v1/departments")
      .send({ code: `ENG${String(ts).slice(-4)}`, name: `Engineering ${ts}` })
      .expect(201);
    const deptId = deptRes.body.department.id as string;

    // Create manager
    const mgrEmail = `m2-mgr-${ts}@test.dev`;
    const mgrRes = await adminA
      .post("/api/v1/users")
      .send({
        employeeCode: `MGR-${ts}`,
        name: "M2 Manager",
        email: mgrEmail,
        password: pass,
        role: Role.MANAGER,
        departmentId: deptId,
      })
      .expect(201);
    const mgrId = mgrRes.body.user.id as string;

    // Duplicate email rejected with 409
    await adminA
      .post("/api/v1/users")
      .send({
        employeeCode: `MGR2-${ts}`,
        name: "Dup",
        email: mgrEmail,
        password: pass,
        role: Role.MANAGER,
      })
      .expect(409);

    // Create employee reporting to manager
    const empEmail = `m2-emp-${ts}@test.dev`;
    const empRes = await adminA
      .post("/api/v1/users")
      .send({
        employeeCode: `EMP-${ts}`,
        name: "M2 Employee",
        email: empEmail,
        password: pass,
        role: Role.EMPLOYEE,
        departmentId: deptId,
        reportingManagerId: mgrId,
      })
      .expect(201);
    const empId = empRes.body.user.id as string;

    // Invalid reporting relationship: employee cannot be assigned as manager
    await adminA
      .patch(`/api/v1/users/${mgrId}`)
      .send({ reportingManagerId: empId })
      .expect(400);

    // Create two teams
    const team1Res = await adminA
      .post("/api/v1/teams")
      .send({ code: `T1-${String(ts).slice(-4)}`, name: `Team 1 ${ts}`, departmentId: deptId })
      .expect(201);
    const team1Id = team1Res.body.team.id as string;

    const team2Res = await adminA
      .post("/api/v1/teams")
      .send({ code: `T2-${String(ts).slice(-4)}`, name: `Team 2 ${ts}`, departmentId: deptId })
      .expect(201);
    const team2Id = team2Res.body.team.id as string;

    // Cannot archive department with active teams
    await adminA.post(`/api/v1/departments/${deptId}/archive`).expect(400);

    // Assign manager & employee to team 1
    await adminA
      .post(`/api/v1/teams/${team1Id}/members`)
      .send({ userId: mgrId, role: "MANAGER" })
      .expect(201);
    await adminA
      .post(`/api/v1/teams/${team1Id}/members`)
      .send({ userId: empId, role: "MEMBER" })
      .expect(201);

    // Cannot assign employee as team MANAGER
    await adminA
      .post(`/api/v1/teams/${team1Id}/members`)
      .send({ userId: empId, role: "MANAGER" })
      .expect(400);

    // Transfer employee from team 1 to team 2
    await adminA
      .post(`/api/v1/teams/${team2Id}/members`)
      .send({ userId: empId, role: "MEMBER", transferFromTeamId: team1Id })
      .expect(201);

    // Create project in team 1
    const projRes = await adminA
      .post("/api/v1/projects")
      .send({
        teamId: team1Id,
        name: `Project ${ts}`,
        priority: "HIGH",
        status: "ACTIVE",
      })
      .expect(201);
    const projId = projRes.body.project.id as string;

    // Cross-team authorization: Manager A cannot access Team 2
    const mgrAgent = request.agent(app);
    await mgrAgent
      .post("/api/v1/auth/login")
      .send({ email: mgrEmail, password: pass })
      .expect(200);
    await mgrAgent.get(`/api/v1/teams/${team2Id}`).expect(403);
    await mgrAgent.get(`/api/v1/projects/${projId}`).expect(200);

    // Employee blocked from user provisioning
    const empAgent = request.agent(app);
    await empAgent
      .post("/api/v1/auth/login")
      .send({ email: empEmail, password: pass })
      .expect(200);
    await empAgent.get("/api/v1/users").expect(403);
    await empAgent.get("/api/v1/dashboard/employee").expect(200);

    // Admin deactivates employee -> revokes employee session immediately
    await adminA.post(`/api/v1/users/${empId}/deactivate`).expect(200);
    await empAgent.get("/api/v1/dashboard/employee").expect(401);

    // Cross-organization isolation: Admin B cannot access Org A resources
    const adminB = request.agent(app);
    await adminB
      .post("/api/v1/auth/login")
      .send({ email: adminBEmail, password: pass })
      .expect(200);
    await adminB.get(`/api/v1/users/${mgrId}`).expect(403);
    await adminB.get(`/api/v1/departments/${deptId}`).expect(403);
    await adminB.get(`/api/v1/projects/${projId}`).expect(403);
  });
});
