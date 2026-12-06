import { z } from "zod";
import pkg from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/errors.js";
import { assertOrganizationAccess, assertTeamAccess, } from "../../middleware/auth.js";
const { TeamMemberRole } = pkg;
export const createTeamSchema = z.object({
    code: z
        .string()
        .trim()
        .toUpperCase()
        .min(2)
        .max(20)
        .regex(/^[A-Z0-9-]+$/, "Team code must be alphanumeric with hyphens"),
    name: z.string().trim().min(2).max(100),
    departmentId: z.string().cuid().nullable().optional(),
    description: z.string().trim().max(300).optional(),
});
export const updateTeamSchema = z.object({
    code: z
        .string()
        .trim()
        .toUpperCase()
        .min(2)
        .max(20)
        .regex(/^[A-Z0-9-]+$/)
        .optional(),
    name: z.string().trim().min(2).max(100).optional(),
    departmentId: z.string().cuid().nullable().optional(),
    description: z.string().trim().max(300).nullable().optional(),
    isActive: z.boolean().optional(),
});
export const assignMemberSchema = z.object({
    userId: z.string().cuid(),
    role: z.nativeEnum(TeamMemberRole),
    transferFromTeamId: z.string().cuid().optional(),
});
export const teamService = {
    async list(ctx, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));
        const where = {
            organizationId: ctx.organizationId,
            ...(query.departmentId ? { departmentId: query.departmentId } : {}),
            ...(query.status === "active"
                ? { isActive: true }
                : query.status === "archived"
                    ? { isActive: false }
                    : {}),
            ...(query.q
                ? {
                    OR: [
                        { name: { contains: query.q, mode: "insensitive" } },
                        { code: { contains: query.q, mode: "insensitive" } },
                    ],
                }
                : {}),
            ...(ctx.role === "MANAGER"
                ? { members: { some: { userId: ctx.userId } } }
                : {}),
        };
        const [items, total] = await Promise.all([
            prisma.team.findMany({
                where,
                orderBy: [{ isActive: "desc" }, { name: "asc" }],
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: {
                    department: { select: { id: true, name: true, code: true } },
                    members: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    employeeCode: true,
                                    name: true,
                                    email: true,
                                    role: true,
                                    isActive: true,
                                    wipLimit: true,
                                },
                            },
                        },
                    },
                    _count: { select: { projects: true, tasks: true } },
                },
            }),
            prisma.team.count({ where }),
        ]);
        return {
            items,
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
        };
    },
    async getById(ctx, teamId) {
        await assertTeamAccess(ctx, teamId, false);
        const team = await prisma.team.findUnique({
            where: { id: teamId },
            include: {
                department: { select: { id: true, name: true, code: true } },
                members: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                employeeCode: true,
                                name: true,
                                email: true,
                                role: true,
                                jobTitle: true,
                                isActive: true,
                                wipLimit: true,
                            },
                        },
                    },
                },
                projects: {
                    select: { id: true, code: true, name: true, status: true, priority: true },
                },
            },
        });
        if (!team)
            throw new AppError("Team not found", 404, "NOT_FOUND");
        return team;
    },
    async create(ctx, rawInput) {
        const data = createTeamSchema.parse(rawInput);
        if (data.departmentId) {
            const dept = await prisma.department.findUnique({
                where: { id: data.departmentId },
                select: { organizationId: true, isActive: true },
            });
            if (!dept || dept.organizationId !== ctx.organizationId || !dept.isActive) {
                throw new AppError("Active department not found in organization", 400, "INVALID_DEPARTMENT");
            }
        }
        return prisma.$transaction(async (tx) => {
            const team = await tx.team.create({
                data: {
                    organizationId: ctx.organizationId,
                    departmentId: data.departmentId ?? null,
                    code: data.code,
                    name: data.name,
                    description: data.description ?? null,
                    isActive: true,
                },
                include: {
                    department: { select: { id: true, name: true, code: true } },
                },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "TEAM_CREATED",
                    entityType: "Team",
                    entityId: team.id,
                    metadata: { code: team.code, name: team.name, departmentId: team.departmentId },
                },
            });
            return team;
        });
    },
    async update(ctx, teamId, rawInput) {
        const data = updateTeamSchema.parse(rawInput);
        const existing = await prisma.team.findUnique({
            where: { id: teamId },
            select: { organizationId: true },
        });
        if (!existing)
            throw new AppError("Team not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        if (data.departmentId) {
            const dept = await prisma.department.findUnique({
                where: { id: data.departmentId },
                select: { organizationId: true, isActive: true },
            });
            if (!dept || dept.organizationId !== ctx.organizationId || !dept.isActive) {
                throw new AppError("Active department not found in organization", 400, "INVALID_DEPARTMENT");
            }
        }
        return prisma.$transaction(async (tx) => {
            const updated = await tx.team.update({
                where: { id: teamId },
                data: {
                    ...(data.code !== undefined ? { code: data.code } : {}),
                    ...(data.name !== undefined ? { name: data.name } : {}),
                    ...(data.departmentId !== undefined ? { departmentId: data.departmentId } : {}),
                    ...(data.description !== undefined ? { description: data.description } : {}),
                    ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
                },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "TEAM_UPDATED",
                    entityType: "Team",
                    entityId: updated.id,
                    metadata: { updatedFields: Object.keys(data) },
                },
            });
            return updated;
        });
    },
    async getMembers(ctx, teamId) {
        await assertTeamAccess(ctx, teamId, false);
        return prisma.teamMember.findMany({
            where: { teamId },
            include: {
                user: {
                    select: {
                        id: true,
                        employeeCode: true,
                        name: true,
                        email: true,
                        role: true,
                        jobTitle: true,
                        isActive: true,
                        wipLimit: true,
                    },
                },
            },
        });
    },
    async assignMember(ctx, teamId, rawInput) {
        const data = assignMemberSchema.parse(rawInput);
        const [team, user] = await Promise.all([
            prisma.team.findUnique({
                where: { id: teamId },
                select: { id: true, organizationId: true, isActive: true, departmentId: true },
            }),
            prisma.user.findUnique({
                where: { id: data.userId },
                select: { id: true, organizationId: true, role: true, isActive: true, departmentId: true },
            }),
        ]);
        if (!team)
            throw new AppError("Team not found", 404, "NOT_FOUND");
        if (!user)
            throw new AppError("User not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, team.organizationId);
        assertOrganizationAccess(ctx, user.organizationId);
        if (!team.isActive) {
            throw new AppError("Cannot assign members to an archived team", 400, "TEAM_ARCHIVED");
        }
        if (!user.isActive) {
            throw new AppError("Cannot assign an inactive user to a team", 400, "USER_INACTIVE");
        }
        if (data.role === "MANAGER" && user.role === "EMPLOYEE") {
            throw new AppError("An EMPLOYEE account cannot be assigned as a team MANAGER", 400, "INVALID_TEAM_MANAGER_ROLE");
        }
        if (data.transferFromTeamId) {
            const sourceTeam = await prisma.team.findUnique({
                where: { id: data.transferFromTeamId },
                select: { organizationId: true },
            });
            if (!sourceTeam || sourceTeam.organizationId !== ctx.organizationId) {
                throw new AppError("Source team not found in organization", 400, "INVALID_SOURCE_TEAM");
            }
        }
        return prisma.$transaction(async (tx) => {
            if (data.transferFromTeamId) {
                await tx.teamMember.deleteMany({
                    where: { teamId: data.transferFromTeamId, userId: data.userId },
                });
            }
            const membership = await tx.teamMember.upsert({
                where: { teamId_userId: { teamId, userId: data.userId } },
                update: { role: data.role },
                create: { teamId, userId: data.userId, role: data.role },
                include: {
                    user: {
                        select: { id: true, employeeCode: true, name: true, email: true, role: true },
                    },
                },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: data.transferFromTeamId ? "TEAM_MEMBER_TRANSFERRED" : "TEAM_MEMBER_ASSIGNED",
                    entityType: "TeamMember",
                    entityId: membership.id,
                    metadata: {
                        teamId,
                        userId: data.userId,
                        teamRole: data.role,
                        transferFromTeamId: data.transferFromTeamId ?? null,
                    },
                },
            });
            return membership;
        });
    },
    async removeMember(ctx, teamId, userId) {
        await assertTeamAccess(ctx, teamId, false);
        const existing = await prisma.teamMember.findUnique({
            where: { teamId_userId: { teamId, userId } },
        });
        if (!existing) {
            throw new AppError("Team membership not found", 404, "NOT_FOUND");
        }
        await prisma.$transaction(async (tx) => {
            await tx.teamMember.delete({
                where: { teamId_userId: { teamId, userId } },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "TEAM_MEMBER_REMOVED",
                    entityType: "TeamMember",
                    entityId: existing.id,
                    metadata: { teamId, userId },
                },
            });
        });
    },
    async archive(ctx, teamId) {
        const existing = await prisma.team.findUnique({
            where: { id: teamId },
            select: { organizationId: true },
        });
        if (!existing)
            throw new AppError("Team not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        return prisma.$transaction(async (tx) => {
            const archived = await tx.team.update({
                where: { id: teamId },
                data: { isActive: false },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "TEAM_ARCHIVED",
                    entityType: "Team",
                    entityId: archived.id,
                },
            });
            return archived;
        });
    },
};
