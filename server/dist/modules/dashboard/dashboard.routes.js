import { Router } from "express";
import pkg from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
const { Role } = pkg;
export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);
dashboardRouter.get("/admin", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const orgId = req.auth.organizationId;
        const [employeeCount, managerCount, activeUserCount, inactiveUserCount, departmentCount, teamCount, activeProjectCount, activePolicy, recentAuditLogs,] = await Promise.all([
            prisma.user.count({
                where: { organizationId: orgId, role: Role.EMPLOYEE },
            }),
            prisma.user.count({
                where: { organizationId: orgId, role: Role.MANAGER },
            }),
            prisma.user.count({
                where: { organizationId: orgId, isActive: true },
            }),
            prisma.user.count({
                where: { organizationId: orgId, isActive: false },
            }),
            prisma.department.count({
                where: { organizationId: orgId, isActive: true },
            }),
            prisma.team.count({
                where: { organizationId: orgId, isActive: true },
            }),
            prisma.project.count({
                where: { organizationId: orgId, status: "ACTIVE" },
            }),
            prisma.creditPolicy.findFirst({
                where: { organizationId: orgId, isActive: true },
                orderBy: { version: "desc" },
                select: { version: true, conversionRatePaise: true },
            }),
            prisma.auditLog.findMany({
                where: { organizationId: orgId },
                orderBy: { createdAt: "desc" },
                take: 8,
                include: { actor: { select: { name: true, email: true } } },
            }),
        ]);
        res.json({
            stats: {
                employeeCount,
                managerCount,
                activeUserCount,
                inactiveUserCount,
                departmentCount,
                teamCount,
                activeProjectCount,
            },
            activePolicy: activePolicy ?? { version: 1, conversionRatePaise: 500 },
            recentAuditLogs: recentAuditLogs.map((l) => ({
                id: l.id,
                action: l.action,
                entityType: l.entityType,
                actorName: l.actor?.name ?? "System",
                createdAt: l.createdAt.toISOString(),
            })),
        });
    }
    catch (err) {
        next(err);
    }
});
dashboardRouter.get("/manager", requireRole([Role.MANAGER]), async (req, res, next) => {
    try {
        const { organizationId, userId } = req.auth;
        const [teams, activeProjectCount] = await Promise.all([
            prisma.team.findMany({
                where: {
                    organizationId,
                    isActive: true,
                    members: { some: { userId } },
                },
                include: {
                    department: { select: { name: true } },
                    _count: { select: { members: true, projects: true } },
                },
            }),
            prisma.project.count({
                where: {
                    organizationId,
                    status: "ACTIVE",
                    team: { members: { some: { userId } } },
                },
            }),
        ]);
        const teamMemberIds = await prisma.teamMember.findMany({
            where: { teamId: { in: teams.map((t) => t.id) } },
            select: { userId: true },
            distinct: ["userId"],
        });
        res.json({
            stats: {
                teamCount: teams.length,
                teamMemberCount: teamMemberIds.length,
                activeProjectCount,
            },
            teams: teams.map((t) => ({
                id: t.id,
                code: t.code,
                name: t.name,
                departmentName: t.department?.name ?? null,
                memberCount: t._count.members,
                projectCount: t._count.projects,
            })),
        });
    }
    catch (err) {
        next(err);
    }
});
dashboardRouter.get("/employee", requireRole([Role.EMPLOYEE]), async (req, res, next) => {
    try {
        const { organizationId, userId } = req.auth;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                employeeCode: true,
                jobTitle: true,
                department: { select: { id: true, name: true, code: true } },
                reportingManager: {
                    select: { id: true, name: true, email: true, jobTitle: true },
                },
                teamMemberships: {
                    include: {
                        team: {
                            select: {
                                id: true,
                                code: true,
                                name: true,
                                projects: {
                                    where: { organizationId, isActive: true },
                                    select: {
                                        id: true,
                                        code: true,
                                        name: true,
                                        status: true,
                                        priority: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        const teams = (user?.teamMemberships ?? []).map((tm) => ({
            id: tm.team.id,
            code: tm.team.code,
            name: tm.team.name,
            role: tm.role,
        }));
        const projects = (user?.teamMemberships ?? []).flatMap((tm) => tm.team.projects);
        res.json({
            profile: {
                employeeCode: user?.employeeCode ?? null,
                jobTitle: user?.jobTitle ?? null,
                department: user?.department ?? null,
                reportingManager: user?.reportingManager ?? null,
            },
            teams,
            projects,
        });
    }
    catch (err) {
        next(err);
    }
});
