import {
  PrismaClient,
  ProjectStatus,
  Role,
  TaskPriority,
  TeamMemberRole,
} from "@prisma/client";
import argon2 from "argon2";
import "dotenv/config";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run development seed in production");
  }

  const passwordHash = await argon2.hash("TaskLedger@2026!", {
    type: argon2.argon2id,
  });

  const org = await prisma.organization.upsert({
    where: { slug: "acme-corp" },
    update: {},
    create: {
      name: "Acme Enterprise",
      slug: "acme-corp",
      defaultWipLimit: 2,
      defaultReviewDays: 2,
    },
  });

  await prisma.creditPolicy.upsert({
    where: {
      organizationId_version: {
        organizationId: org.id,
        version: 1,
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      version: 1,
      conversionRatePaise: 500,
      maxCreditsPerTask: 100,
      effortConfigJson: {
        UP_TO_30M: 5,
        FROM_30M_TO_2H: 10,
        FROM_2H_TO_4H: 20,
        FROM_4H_TO_8H: 30,
        OVER_8H: 50,
      },
      complexityConfigJson: {
        ROUTINE: 5,
        MODERATE: 15,
        ADVANCED: 30,
      },
      impactConfigJson: {
        LOW: 5,
        MEDIUM: 10,
        HIGH: 20,
      },
      isActive: true,
    },
  });

  const department = await prisma.department.upsert({
    where: {
      organizationId_name: {
        organizationId: org.id,
        name: "Engineering",
      },
    },
    update: { code: "ENG", isActive: true },
    create: {
      organizationId: org.id,
      code: "ENG",
      name: "Engineering",
      description: "Core product engineering and platform infrastructure",
      isActive: true,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@taskledger.dev" },
    update: {
      passwordHash,
      isActive: true,
      employeeCode: "TL-ADM-001",
      departmentId: department.id,
    },
    create: {
      organizationId: org.id,
      employeeCode: "TL-ADM-001",
      email: "admin@taskledger.dev",
      name: "Aarav Mehta",
      passwordHash,
      role: Role.ADMIN,
      jobTitle: "Operations Administrator",
      departmentId: department.id,
      isActive: true,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@taskledger.dev" },
    update: {
      passwordHash,
      isActive: true,
      employeeCode: "TL-MGR-001",
      departmentId: department.id,
    },
    create: {
      organizationId: org.id,
      employeeCode: "TL-MGR-001",
      email: "manager@taskledger.dev",
      name: "Priya Sharma",
      passwordHash,
      role: Role.MANAGER,
      jobTitle: "Engineering Manager",
      departmentId: department.id,
      isActive: true,
    },
  });

  await prisma.department.update({
    where: { id: department.id },
    data: { headId: manager.id },
  });

  const employee = await prisma.user.upsert({
    where: { email: "employee@taskledger.dev" },
    update: {
      passwordHash,
      isActive: true,
      employeeCode: "TL-EMP-001",
      departmentId: department.id,
      reportingManagerId: manager.id,
    },
    create: {
      organizationId: org.id,
      employeeCode: "TL-EMP-001",
      email: "employee@taskledger.dev",
      name: "Rohan Verma",
      passwordHash,
      role: Role.EMPLOYEE,
      jobTitle: "Senior Software Engineer",
      departmentId: department.id,
      reportingManagerId: manager.id,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "inactive@taskledger.dev" },
    update: {
      passwordHash,
      isActive: false,
      employeeCode: "TL-EMP-999",
    },
    create: {
      organizationId: org.id,
      employeeCode: "TL-EMP-999",
      email: "inactive@taskledger.dev",
      name: "Inactive User",
      passwordHash,
      role: Role.EMPLOYEE,
      jobTitle: "Former Contractor",
      isActive: false,
    },
  });

  const team = await prisma.team.upsert({
    where: {
      organizationId_name: {
        organizationId: org.id,
        name: "Core Platform",
      },
    },
    update: { code: "CORE", isActive: true },
    create: {
      organizationId: org.id,
      departmentId: department.id,
      code: "CORE",
      name: "Core Platform",
      description: "Backend APIs, security, and ledger systems",
      isActive: true,
    },
  });

  await prisma.teamMember.upsert({
    where: {
      teamId_userId: { teamId: team.id, userId: manager.id },
    },
    update: {},
    create: {
      teamId: team.id,
      userId: manager.id,
      role: TeamMemberRole.MANAGER,
    },
  });

  await prisma.teamMember.upsert({
    where: {
      teamId_userId: { teamId: team.id, userId: employee.id },
    },
    update: {},
    create: {
      teamId: team.id,
      userId: employee.id,
      role: TeamMemberRole.MEMBER,
    },
  });

  await prisma.project.upsert({
    where: {
      organizationId_code: { organizationId: org.id, code: "TL-CORE" },
    },
    update: {
      departmentId: department.id,
      projectManagerId: manager.id,
      createdById: admin.id,
      status: ProjectStatus.ACTIVE,
      priority: TaskPriority.HIGH,
    },
    create: {
      organizationId: org.id,
      departmentId: department.id,
      teamId: team.id,
      projectManagerId: manager.id,
      createdById: admin.id,
      code: "TL-CORE",
      name: "TaskLedger Core Platform",
      description: "Primary enterprise platform delivery",
      priority: TaskPriority.HIGH,
      status: ProjectStatus.ACTIVE,
      isActive: true,
    },
  });

  console.log("Seeded organization:", org.name);
  console.log("Seeded users:", admin.email, manager.email, employee.email);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
