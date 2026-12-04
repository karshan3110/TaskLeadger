import { PrismaClient, Role, TeamMemberRole } from "@prisma/client";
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

  const admin = await prisma.user.upsert({
    where: { email: "admin@taskledger.dev" },
    update: { passwordHash, isActive: true },
    create: {
      organizationId: org.id,
      email: "admin@taskledger.dev",
      name: "Aarav Mehta",
      passwordHash,
      role: Role.ADMIN,
      jobTitle: "Operations Administrator",
      isActive: true,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@taskledger.dev" },
    update: { passwordHash, isActive: true },
    create: {
      organizationId: org.id,
      email: "manager@taskledger.dev",
      name: "Priya Sharma",
      passwordHash,
      role: Role.MANAGER,
      jobTitle: "Engineering Manager",
      isActive: true,
    },
  });

  const employee = await prisma.user.upsert({
    where: { email: "employee@taskledger.dev" },
    update: { passwordHash, isActive: true },
    create: {
      organizationId: org.id,
      email: "employee@taskledger.dev",
      name: "Rohan Verma",
      passwordHash,
      role: Role.EMPLOYEE,
      jobTitle: "Senior Software Engineer",
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "inactive@taskledger.dev" },
    update: { passwordHash, isActive: false },
    create: {
      organizationId: org.id,
      email: "inactive@taskledger.dev",
      name: "Inactive User",
      passwordHash,
      role: Role.EMPLOYEE,
      jobTitle: "Former Contractor",
      isActive: false,
    },
  });

  const department = await prisma.department.upsert({
    where: {
      organizationId_name: {
        organizationId: org.id,
        name: "Engineering",
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      name: "Engineering",
      description: "Core product engineering and platform infrastructure",
    },
  });

  const team = await prisma.team.upsert({
    where: {
      organizationId_name: {
        organizationId: org.id,
        name: "Core Platform",
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      departmentId: department.id,
      name: "Core Platform",
      description: "Backend APIs, security, and ledger systems",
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
    update: {},
    create: {
      organizationId: org.id,
      teamId: team.id,
      code: "TL-CORE",
      name: "TaskLedger Core Platform",
      description: "Primary enterprise platform delivery",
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
