import { z } from "zod";
import pkg from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/errors.js";
import { assertOrganizationAccess } from "../../middleware/auth.js";
const { Prisma } = pkg;
export const createDepartmentSchema = z.object({
    code: z
        .string()
        .trim()
        .toUpperCase()
        .min(2)
        .max(20)
        .regex(/^[A-Z0-9-]+$/, "Department code must be alphanumeric with hyphens"),
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(300).optional(),
    headId: z.string().cuid().nullable().optional(),
});
export const updateDepartmentSchema = z.object({
    code: z
        .string()
        .trim()
        .toUpperCase()
        .min(2)
        .max(20)
        .regex(/^[A-Z0-9-]+$/)
        .optional(),
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    headId: z.string().cuid().nullable().optional(),
    isActive: z.boolean().optional(),
});
export const departmentService = {
    async list(ctx, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));
        const where = {
            organizationId: ctx.organizationId,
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
        };
        const [items, total] = await Promise.all([
            prisma.department.findMany({
                where,
                orderBy: [{ isActive: "desc" }, { name: "asc" }],
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: {
                    head: { select: { id: true, name: true, email: true, role: true } },
                    _count: { select: { teams: true, members: true, projects: true } },
                },
            }),
            prisma.department.count({ where }),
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
        const dept = await prisma.department.findUnique({
            where: { id },
            include: {
                head: { select: { id: true, name: true, email: true, role: true } },
                teams: { select: { id: true, code: true, name: true, isActive: true } },
                members: {
                    select: { id: true, employeeCode: true, name: true, email: true, role: true, isActive: true },
                },
            },
        });
        if (!dept)
            throw new AppError("Department not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, dept.organizationId);
        return dept;
    },
    async create(ctx, rawInput) {
        const data = createDepartmentSchema.parse(rawInput);
        if (data.headId) {
            const head = await prisma.user.findUnique({
                where: { id: data.headId },
                select: { organizationId: true, role: true, isActive: true },
            });
            if (!head || head.organizationId !== ctx.organizationId || !head.isActive) {
                throw new AppError("Department head must be an active user in the organization", 400, "INVALID_HEAD");
            }
            if (head.role === "EMPLOYEE") {
                throw new AppError("An EMPLOYEE cannot be assigned as department head", 400, "INVALID_HEAD_ROLE");
            }
        }
        return prisma.$transaction(async (tx) => {
            const dept = await tx.department.create({
                data: {
                    organizationId: ctx.organizationId,
                    code: data.code,
                    name: data.name,
                    description: data.description ?? null,
                    headId: data.headId ?? null,
                    isActive: true,
                },
                include: {
                    head: { select: { id: true, name: true, email: true, role: true } },
                    _count: { select: { teams: true, members: true, projects: true } },
                },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "DEPARTMENT_CREATED",
                    entityType: "Department",
                    entityId: dept.id,
                    metadata: { code: dept.code, name: dept.name, headId: dept.headId },
                },
            });
            return dept;
        });
    },
    async update(ctx, id, rawInput) {
        const data = updateDepartmentSchema.parse(rawInput);
        const existing = await prisma.department.findUnique({
            where: { id },
            select: { organizationId: true },
        });
        if (!existing)
            throw new AppError("Department not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        if (data.headId) {
            const head = await prisma.user.findUnique({
                where: { id: data.headId },
                select: { organizationId: true, role: true, isActive: true },
            });
            if (!head || head.organizationId !== ctx.organizationId || !head.isActive) {
                throw new AppError("Department head must be an active user in the organization", 400, "INVALID_HEAD");
            }
            if (head.role === "EMPLOYEE") {
                throw new AppError("An EMPLOYEE cannot be assigned as department head", 400, "INVALID_HEAD_ROLE");
            }
        }
        return prisma.$transaction(async (tx) => {
            const updated = await tx.department.update({
                where: { id },
                data: {
                    ...(data.code !== undefined ? { code: data.code } : {}),
                    ...(data.name !== undefined ? { name: data.name } : {}),
                    ...(data.description !== undefined ? { description: data.description } : {}),
                    ...(data.headId !== undefined ? { headId: data.headId } : {}),
                    ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
                },
                include: {
                    head: { select: { id: true, name: true, email: true, role: true } },
                    _count: { select: { teams: true, members: true, projects: true } },
                },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "DEPARTMENT_UPDATED",
                    entityType: "Department",
                    entityId: updated.id,
                    metadata: { updatedFields: Object.keys(data) },
                },
            });
            return updated;
        });
    },
    async archive(ctx, id) {
        const existing = await prisma.department.findUnique({
            where: { id },
            include: {
                _count: { select: { teams: { where: { isActive: true } } } },
            },
        });
        if (!existing)
            throw new AppError("Department not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        if (existing._count.teams > 0) {
            throw new AppError("Cannot archive a department that still has active teams", 400, "DEPARTMENT_HAS_ACTIVE_TEAMS");
        }
        return prisma.$transaction(async (tx) => {
            const archived = await tx.department.update({
                where: { id },
                data: { isActive: false },
            });
            await tx.auditLog.create({
                data: {
                    organizationId: ctx.organizationId,
                    actorId: ctx.userId,
                    action: "DEPARTMENT_ARCHIVED",
                    entityType: "Department",
                    entityId: archived.id,
                    metadata: Prisma.JsonNull,
                },
            });
            return archived;
        });
    },
};
