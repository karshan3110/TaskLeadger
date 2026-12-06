import { z } from "zod";
import pkg from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/errors.js";
import { assertOrganizationAccess, assertTeamAccess, } from "../../middleware/auth.js";
const { ProjectStatus, TaskPriority } = pkg;
export const createProjectSchema = z.object({
    teamId: z.string().cuid(),
    departmentId: z.string().cuid().nullable().optional(),
    projectManagerId: z.string().cuid().nullable().optional(),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).optional(),
    priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
    status: z.nativeEnum(ProjectStatus).default(ProjectStatus.PLANNED),
    startDate: z.string().datetime().nullable().optional(),
    expectedEndDate: z.string().datetime().nullable().optional(),
});
export const updateProjectSchema = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    projectManagerId: z.string().cuid().nullable().optional(),
    priority: z.nativeEnum(TaskPriority).optional(),
    status: z.nativeEnum(ProjectStatus).optional(),
    startDate: z.string().datetime().nullable().optional(),
    expectedEndDate: z.string().datetime().nullable().optional(),
});
function validateDates(startDate, expectedEndDate) {
    if (startDate && expectedEndDate) {
        if (new Date(expectedEndDate).getTime() < new Date(startDate).getTime()) {
            throw new AppError("Expected completion date cannot be earlier than start date", 400, "INVALID_PROJECT_DATES");
        }
    }
}
export const projectService = {
    async list(ctx, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));
        const where = {
            organizationId: ctx.organizationId,
            ...(query.teamId ? { teamId: query.teamId } : {}),
            ...(query.status && Object.values(ProjectStatus).includes(query.status)
                ? { status: query.status }
                : {}),
            ...(query.q
                ? {
                    OR: [
                        { name: { contains: query.q, mode: "insensitive" } },
                        { code: { contains: query.q, mode: "insensitive" } },
                    ],
                }
                : {}),
            ...(ctx.role !== "ADMIN"
                ? { team: { members: { some: { userId: ctx.userId } } } }
                : {}),
        };
        const [items, total] = await Promise.all([
            prisma.project.findMany({
                where,
                orderBy: [{ createdAt: "desc" }],
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: {
                    team: { select: { id: true, code: true, name: true } },
                    department: { select: { id: true, code: true, name: true } },
                    projectManager: { select: { id: true, name: true, email: true } },
                    createdBy: { select: { id: true, name: true } },
                    _count: { select: { tasks: true } },
                },
            }),
            prisma.project.count({ where }),
        ]);
        return {
            items,
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
        };
    },
    async getById(ctx, id) {
        const project = await prisma.project.findUnique({
            where: { id },
            include: {
                team: {
                    include: {
                        members: {
                            include: {
                                user: { select: { id: true, name: true, email: true, role: true } },
                            },
                        },
                    },
                },
                department: { select: { id: true, code: true, name: true } },
                projectManager: { select: { id: true, name: true, email: true } },
                createdBy: { select: { id: true, name: true } },
            },
        });
        if (!project)
            throw new AppError("Project not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, project.organizationId);
        if (ctx.role !== "ADMIN") {
            await assertTeamAccess(ctx, project.teamId, false);
        }
        return project;
    },
    async create(ctx, rawInput) {
        const data = createProjectSchema.parse(rawInput);
        validateDates(data.startDate, data.expectedEndDate);
        await assertTeamAccess(ctx, data.teamId, ctx.role === "MANAGER");
        const team = await prisma.team.findUnique({
            where: { id: data.teamId },
            select: { departmentId: true, isActive: true },
        });
        if (!team || !team.isActive) {
            throw new AppError("Active team not found", 400, "TEAM_ARCHIVED");
        }
        if (data.projectManagerId) {
            const pm = await prisma.user.findUnique({
                where: { id: data.projectManagerId },
                select: { organizationId: true, role: true, isActive: true },
            });
            if (!pm || pm.organizationId !== ctx.organizationId || !pm.isActive) {
                throw new AppError("Project manager must be an active user in the organization", 400, "INVALID_PROJECT_MANAGER");
            }
            if (pm.role === "EMPLOYEE") {
                throw new AppError("An EMPLOYEE cannot be assigned as project manager", 400, "INVALID_MANAGER_ROLE");
            }
        }
        return prisma.$transaction(async (tx) => {
            const count = await tx.project.count({
                where: { organizationId: ctx.organizationId },
            });
            const code = `PRJ-${String(count + 1).padStart(4, "0")}`;
            const project = await tx.project.create({
                data: {
                    organizationId: ctx.organizationId,
                    teamId: data.teamId,
                    departmentId: data.departmentId ?? team.departmentId ?? null,
                    projectManagerId: data.projectManagerId ?? (ctx.role === "MANAGER" ? ctx.userId : null),
                    createdById: ctx.userId,
                    code,
                    name: data.name,
                    description: data.description ?? null,
                    priority: data.priority,
                    status: data.status,
                    startDate: data.startDate ? new Date(data.startDate) : null,
                    expectedEndDate: data.expectedEndDate ? new Date(data.expectedEndDate) : null,
                    isActive: data.status !== ProjectStatus.ARCHIVED,
                },
                include: {
                    team: { select: { id: true, code: true, name: true } },
                    department: { select: { id: true, code: true, name: true } },
                    projectManager: { select: { id: true, name: true, email: true } },
                },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "PROJECT_CREATED",
                    entityType: "Project",
                    entityId: project.id,
                    metadata: { code: project.code, teamId: project.teamId, status: project.status },
                },
            });
            return project;
        });
    },
    async update(ctx, id, rawInput) {
        const data = updateProjectSchema.parse(rawInput);
        validateDates(data.startDate, data.expectedEndDate);
        const existing = await prisma.project.findUnique({
            where: { id },
            select: { organizationId: true, teamId: true },
        });
        if (!existing)
            throw new AppError("Project not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        await assertTeamAccess(ctx, existing.teamId, ctx.role === "MANAGER");
        if (data.projectManagerId) {
            const pm = await prisma.user.findUnique({
                where: { id: data.projectManagerId },
                select: { organizationId: true, role: true, isActive: true },
            });
            if (!pm || pm.organizationId !== ctx.organizationId || !pm.isActive || pm.role === "EMPLOYEE") {
                throw new AppError("Invalid project manager", 400, "INVALID_PROJECT_MANAGER");
            }
        }
        return prisma.$transaction(async (tx) => {
            const updated = await tx.project.update({
                where: { id },
                data: {
                    ...(data.name !== undefined ? { name: data.name } : {}),
                    ...(data.description !== undefined ? { description: data.description } : {}),
                    ...(data.projectManagerId !== undefined ? { projectManagerId: data.projectManagerId } : {}),
                    ...(data.priority !== undefined ? { priority: data.priority } : {}),
                    ...(data.status !== undefined
                        ? { status: data.status, isActive: data.status !== ProjectStatus.ARCHIVED }
                        : {}),
                    ...(data.startDate !== undefined
                        ? { startDate: data.startDate ? new Date(data.startDate) : null }
                        : {}),
                    ...(data.expectedEndDate !== undefined
                        ? { expectedEndDate: data.expectedEndDate ? new Date(data.expectedEndDate) : null }
                        : {}),
                },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "PROJECT_UPDATED",
                    entityType: "Project",
                    entityId: updated.id,
                    metadata: { status: updated.status, updatedFields: Object.keys(data) },
                },
            });
            return updated;
        });
    },
    async archive(ctx, id) {
        const existing = await prisma.project.findUnique({
            where: { id },
            select: { organizationId: true, teamId: true },
        });
        if (!existing)
            throw new AppError("Project not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        await assertTeamAccess(ctx, existing.teamId, ctx.role === "MANAGER");
        return prisma.$transaction(async (tx) => {
            const archived = await tx.project.update({
                where: { id },
                data: { status: ProjectStatus.ARCHIVED, isActive: false },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "PROJECT_ARCHIVED",
                    entityType: "Project",
                    entityId: archived.id,
                },
            });
            return archived;
        });
    },
};
