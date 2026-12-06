import pkg from "@prisma/client";
import { prisma } from "../../db/prisma.js";
const { Prisma, TeamMemberRole } = pkg;
const userPublicSelect = {
    id: true,
    organizationId: true,
    employeeCode: true,
    email: true,
    name: true,
    role: true,
    jobTitle: true,
    departmentId: true,
    reportingManagerId: true,
    joiningDate: true,
    mustChangePassword: true,
    isActive: true,
    wipLimit: true,
    sessionVersion: true,
    lastLoginAt: true,
    createdAt: true,
    updatedAt: true,
    department: { select: { id: true, name: true, code: true } },
    reportingManager: { select: { id: true, name: true, email: true } },
    teamMemberships: {
        include: {
            team: { select: { id: true, name: true, code: true } },
        },
    },
};
export const userRepository = {
    async list(params) {
        const [items, total] = await Promise.all([
            prisma.user.findMany({
                where: params.where,
                orderBy: params.orderBy,
                skip: params.skip,
                take: params.take,
                select: userPublicSelect,
            }),
            prisma.user.count({ where: params.where }),
        ]);
        return { items, total };
    },
    findById(id) {
        return prisma.user.findUnique({
            where: { id },
            select: userPublicSelect,
        });
    },
    findBasicById(id) {
        return prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                organizationId: true,
                role: true,
                isActive: true,
                reportingManagerId: true,
            },
        });
    },
    countActiveAdmins(organizationId, excludeUserId) {
        return prisma.user.count({
            where: {
                organizationId,
                role: "ADMIN",
                isActive: true,
                ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
            },
        });
    },
    createWithAudit(params) {
        return prisma.$transaction(async (tx) => {
            const created = await tx.user.create({
                data: {
                    organizationId: params.organizationId,
                    employeeCode: params.employeeCode,
                    name: params.name,
                    email: params.email,
                    passwordHash: params.passwordHash,
                    role: params.role,
                    departmentId: params.departmentId,
                    reportingManagerId: params.reportingManagerId,
                    jobTitle: params.jobTitle,
                    joiningDate: params.joiningDate,
                    mustChangePassword: params.mustChangePassword,
                    isActive: params.isActive,
                    wipLimit: params.wipLimit,
                },
                select: userPublicSelect,
            });
            if (params.teamId) {
                await tx.teamMember.create({
                    data: {
                        teamId: params.teamId,
                        userId: created.id,
                        role: params.role === "MANAGER"
                            ? TeamMemberRole.MANAGER
                            : TeamMemberRole.MEMBER,
                    },
                });
            }
            await tx.auditLog.create({
                data: {
                    organizationId: params.organizationId,
                    actorId: params.actorId,
                    action: "USER_CREATED",
                    entityType: "User",
                    entityId: created.id,
                    metadata: {
                        employeeCode: created.employeeCode,
                        email: created.email,
                        role: created.role,
                        departmentId: created.departmentId,
                        teamId: params.teamId,
                    },
                },
            });
            return tx.user.findUniqueOrThrow({
                where: { id: created.id },
                select: userPublicSelect,
            });
        });
    },
    updateWithAudit(params) {
        return prisma.$transaction(async (tx) => {
            const updated = await tx.user.update({
                where: { id: params.userId },
                data: {
                    ...params.data,
                    ...(params.revokeSessions
                        ? { sessionVersion: { increment: 1 } }
                        : {}),
                },
                select: userPublicSelect,
            });
            if (params.revokeSessions) {
                await tx.userSession.updateMany({
                    where: { userId: params.userId, revokedAt: null },
                    data: { revokedAt: new Date() },
                });
            }
            await tx.auditLog.create({
                data: {
                    organizationId: params.organizationId,
                    actorId: params.actorId,
                    action: params.action,
                    entityType: "User",
                    entityId: params.userId,
                    metadata: params.metadata ?? Prisma.JsonNull,
                },
            });
            return updated;
        });
    },
};
