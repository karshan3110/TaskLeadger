import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/errors.js";
import { hashPassword } from "../../utils/password.js";
import { assertOrganizationAccess, } from "../../middleware/auth.js";
import { userRepository } from "./user.repository.js";
import { createUserSchema, listUsersQuerySchema, resetPasswordSchema, updateUserSchema, } from "./user.validator.js";
async function validateOrgHierarchyRefs(params) {
    if (params.departmentId) {
        const dept = await prisma.department.findUnique({
            where: { id: params.departmentId },
            select: { organizationId: true, isActive: true },
        });
        if (!dept || dept.organizationId !== params.organizationId) {
            throw new AppError("Department not found in organization", 400, "INVALID_DEPARTMENT");
        }
        if (!dept.isActive) {
            throw new AppError("Cannot assign to an archived department", 400, "DEPARTMENT_ARCHIVED");
        }
    }
    if (params.teamId) {
        const team = await prisma.team.findUnique({
            where: { id: params.teamId },
            select: { organizationId: true, departmentId: true, isActive: true },
        });
        if (!team || team.organizationId !== params.organizationId) {
            throw new AppError("Team not found in organization", 400, "INVALID_TEAM");
        }
        if (!team.isActive) {
            throw new AppError("Cannot assign to an archived team", 400, "TEAM_ARCHIVED");
        }
        if (params.departmentId &&
            team.departmentId &&
            team.departmentId !== params.departmentId) {
            throw new AppError("Team belongs to a different department", 400, "INCONSISTENT_DEPARTMENT_TEAM");
        }
    }
    if (params.reportingManagerId) {
        if (params.userId && params.reportingManagerId === params.userId) {
            throw new AppError("User cannot report to themselves", 400, "CIRCULAR_REPORTING");
        }
        const mgr = await prisma.user.findUnique({
            where: { id: params.reportingManagerId },
            select: {
                id: true,
                organizationId: true,
                role: true,
                isActive: true,
                reportingManagerId: true,
            },
        });
        if (!mgr || mgr.organizationId !== params.organizationId) {
            throw new AppError("Reporting manager not found in organization", 400, "INVALID_MANAGER");
        }
        if (!mgr.isActive) {
            throw new AppError("Cannot assign an inactive reporting manager", 400, "INACTIVE_MANAGER");
        }
        if (mgr.role === "EMPLOYEE") {
            throw new AppError("An EMPLOYEE cannot be assigned as a reporting manager", 400, "INVALID_MANAGER_ROLE");
        }
        // Detect circular reporting chains
        if (params.userId) {
            let cursor = mgr.reportingManagerId;
            const visited = new Set([params.userId, mgr.id]);
            while (cursor) {
                if (visited.has(cursor)) {
                    throw new AppError("Circular reporting relationship detected", 400, "CIRCULAR_REPORTING");
                }
                visited.add(cursor);
                const parent = await prisma.user.findUnique({
                    where: { id: cursor },
                    select: { reportingManagerId: true },
                });
                cursor = parent?.reportingManagerId ?? null;
            }
        }
    }
}
export const userService = {
    async list(ctx, rawQuery) {
        const query = listUsersQuerySchema.parse(rawQuery);
        const where = {
            organizationId: ctx.organizationId,
            ...(query.role ? { role: query.role } : {}),
            ...(query.departmentId ? { departmentId: query.departmentId } : {}),
            ...(query.teamId
                ? { teamMemberships: { some: { teamId: query.teamId } } }
                : {}),
            ...(query.status === "active"
                ? { isActive: true }
                : query.status === "inactive"
                    ? { isActive: false }
                    : {}),
            ...(query.q
                ? {
                    OR: [
                        { name: { contains: query.q, mode: "insensitive" } },
                        { email: { contains: query.q, mode: "insensitive" } },
                        { employeeCode: { contains: query.q, mode: "insensitive" } },
                        { jobTitle: { contains: query.q, mode: "insensitive" } },
                    ],
                }
                : {}),
        };
        // Managers may only view employees within their authorized teams
        if (ctx.role === "MANAGER") {
            where.teamMemberships = {
                some: {
                    team: {
                        members: { some: { userId: ctx.userId } },
                    },
                },
            };
        }
        const orderBy = {
            [query.sortBy]: query.sortOrder,
        };
        const { items, total } = await userRepository.list({
            where,
            orderBy,
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
        });
        return {
            items,
            total,
            page: query.page,
            pageSize: query.pageSize,
            totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
        };
    },
    async getById(ctx, targetUserId) {
        const user = await userRepository.findById(targetUserId);
        if (!user) {
            throw new AppError("User not found", 404, "NOT_FOUND");
        }
        assertOrganizationAccess(ctx, user.organizationId);
        if (ctx.role === "EMPLOYEE" && user.id !== ctx.userId) {
            throw new AppError("Access denied", 403, "FORBIDDEN");
        }
        if (ctx.role === "MANAGER" && user.id !== ctx.userId) {
            const sharedTeam = await prisma.teamMember.findFirst({
                where: {
                    userId: user.id,
                    team: { members: { some: { userId: ctx.userId } } },
                },
            });
            if (!sharedTeam) {
                throw new AppError("User is outside your authorized team scope", 403, "FORBIDDEN");
            }
        }
        return user;
    },
    async create(ctx, rawInput) {
        const data = createUserSchema.parse(rawInput);
        await validateOrgHierarchyRefs({
            organizationId: ctx.organizationId,
            departmentId: data.departmentId ?? null,
            teamId: data.teamId ?? null,
            reportingManagerId: data.reportingManagerId ?? null,
        });
        const passwordHash = await hashPassword(data.password);
        return userRepository.createWithAudit({
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            employeeCode: data.employeeCode,
            name: data.name,
            email: data.email,
            passwordHash,
            role: data.role,
            departmentId: data.departmentId ?? null,
            teamId: data.teamId ?? null,
            reportingManagerId: data.reportingManagerId ?? null,
            jobTitle: data.jobTitle ?? null,
            joiningDate: data.joiningDate ? new Date(data.joiningDate) : null,
            mustChangePassword: data.mustChangePassword,
            isActive: data.isActive,
            wipLimit: data.wipLimit,
        });
    },
    async update(ctx, targetUserId, rawInput) {
        const data = updateUserSchema.parse(rawInput);
        const existing = await userRepository.findBasicById(targetUserId);
        if (!existing) {
            throw new AppError("User not found", 404, "NOT_FOUND");
        }
        assertOrganizationAccess(ctx, existing.organizationId);
        if (data.role && existing.role === "ADMIN" && data.role !== "ADMIN") {
            if (existing.id === ctx.userId) {
                throw new AppError("Cannot demote your own admin role", 400, "SELF_DEMOTION_BLOCKED");
            }
            const otherAdmins = await userRepository.countActiveAdmins(ctx.organizationId, existing.id);
            if (otherAdmins === 0) {
                throw new AppError("Cannot demote the last active administrator", 400, "LAST_ADMIN_PROTECTED");
            }
        }
        await validateOrgHierarchyRefs({
            organizationId: ctx.organizationId,
            userId: targetUserId,
            departmentId: data.departmentId,
            reportingManagerId: data.reportingManagerId,
        });
        const roleChanged = data.role !== undefined && data.role !== existing.role;
        return userRepository.updateWithAudit({
            userId: targetUserId,
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            data: {
                ...(data.employeeCode !== undefined ? { employeeCode: data.employeeCode } : {}),
                ...(data.name !== undefined ? { name: data.name } : {}),
                ...(data.role !== undefined ? { role: data.role } : {}),
                ...(data.departmentId !== undefined ? { departmentId: data.departmentId } : {}),
                ...(data.reportingManagerId !== undefined
                    ? { reportingManagerId: data.reportingManagerId }
                    : {}),
                ...(data.jobTitle !== undefined ? { jobTitle: data.jobTitle } : {}),
                ...(data.joiningDate !== undefined
                    ? { joiningDate: data.joiningDate ? new Date(data.joiningDate) : null }
                    : {}),
                ...(data.wipLimit !== undefined ? { wipLimit: data.wipLimit } : {}),
            },
            action: "USER_UPDATED",
            revokeSessions: roleChanged,
            metadata: { updatedFields: Object.keys(data) },
        });
    },
    async activate(ctx, targetUserId) {
        const existing = await userRepository.findBasicById(targetUserId);
        if (!existing)
            throw new AppError("User not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        return userRepository.updateWithAudit({
            userId: targetUserId,
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            data: { isActive: true },
            action: "USER_ACTIVATED",
            revokeSessions: false,
        });
    },
    async deactivate(ctx, targetUserId) {
        const existing = await userRepository.findBasicById(targetUserId);
        if (!existing)
            throw new AppError("User not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        if (existing.id === ctx.userId) {
            throw new AppError("Cannot deactivate your own account", 400, "SELF_DEACTIVATION_BLOCKED");
        }
        if (existing.role === "ADMIN" && existing.isActive) {
            const otherAdmins = await userRepository.countActiveAdmins(ctx.organizationId, existing.id);
            if (otherAdmins === 0) {
                throw new AppError("Cannot deactivate the last active administrator", 400, "LAST_ADMIN_PROTECTED");
            }
        }
        return userRepository.updateWithAudit({
            userId: targetUserId,
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            data: { isActive: false },
            action: "USER_DEACTIVATED",
            revokeSessions: true,
        });
    },
    async resetPassword(ctx, targetUserId, rawInput) {
        const data = resetPasswordSchema.parse(rawInput);
        const existing = await userRepository.findBasicById(targetUserId);
        if (!existing)
            throw new AppError("User not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        const passwordHash = await hashPassword(data.newPassword);
        return userRepository.updateWithAudit({
            userId: targetUserId,
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            data: {
                passwordHash,
                mustChangePassword: data.mustChangePassword,
            },
            action: "USER_PASSWORD_RESET",
            revokeSessions: true,
            metadata: { mustChangePassword: data.mustChangePassword },
        });
    },
    async revokeSessions(ctx, targetUserId) {
        const existing = await userRepository.findBasicById(targetUserId);
        if (!existing)
            throw new AppError("User not found", 404, "NOT_FOUND");
        assertOrganizationAccess(ctx, existing.organizationId);
        return userRepository.updateWithAudit({
            userId: targetUserId,
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            data: {},
            action: "USER_SESSIONS_REVOKED",
            revokeSessions: true,
        });
    },
};
