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
        const [employeeCount, managerCount, projectCount, activeTaskCount, completedTaskCount, pendingReviewCount, activePolicy, recentAuditLogs,] = await Promise.all([
            prisma.user.count({
                where: { organizationId: orgId, role: Role.EMPLOYEE, isActive: true },
            }),
            prisma.user.count({
                where: { organizationId: orgId, role: Role.MANAGER, isActive: true },
            }),
            prisma.project.count({
                where: { organizationId: orgId, isActive: true },
            }),
            prisma.task.count({
                where: {
                    organizationId: orgId,
                    status: {
                        in: [
                            "ASSIGNED",
                            "ACCEPTED",
                            "IN_PROGRESS",
                            "BLOCKED",
                            "UNDER_REVIEW",
                            "REWORK",
                        ],
                    },
                },
            }),
            prisma.task.count({
                where: { organizationId: orgId, status: "COMPLETED" },
            }),
            prisma.task.count({
                where: { organizationId: orgId, status: "UNDER_REVIEW" },
            }),
            prisma.creditPolicy.findFirst({
                where: { organizationId: orgId, isActive: true },
                orderBy: { version: "desc" },
                select: { version: true, conversionRatePaise: true },
            }),
            prisma.auditLog.findMany({
                where: { organizationId: orgId },
                orderBy: { createdAt: "desc" },
                take: 5,
                include: { actor: { select: { name: true, email: true } } },
            }),
        ]);
        res.json({
            stats: {
                employeeCount,
                managerCount,
                projectCount,
                activeTaskCount,
                completedTaskCount,
                pendingReviewCount,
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
        const [teamCount, assignedCount, activeCount, pendingReviewCount, blockedCount, completedCount,] = await Promise.all([
            prisma.teamMember.count({
                where: { userId, role: "MANAGER" },
            }),
            prisma.task.count({
                where: { organizationId, managerId: userId, status: "ASSIGNED" },
            }),
            prisma.task.count({
                where: {
                    organizationId,
                    managerId: userId,
                    status: { in: ["ACCEPTED", "IN_PROGRESS", "REWORK"] },
                },
            }),
            prisma.task.count({
                where: { organizationId, managerId: userId, status: "UNDER_REVIEW" },
            }),
            prisma.task.count({
                where: { organizationId, managerId: userId, status: "BLOCKED" },
            }),
            prisma.task.count({
                where: { organizationId, managerId: userId, status: "COMPLETED" },
            }),
        ]);
        res.json({
            stats: {
                teamCount,
                assignedCount,
                activeCount,
                pendingReviewCount,
                blockedCount,
                completedCount,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
dashboardRouter.get("/employee", requireRole([Role.EMPLOYEE]), async (req, res, next) => {
    try {
        const { organizationId, userId } = req.auth;
        const [assignedCount, activeCount, pendingReviewCount, completedCount, ledgerAgg,] = await Promise.all([
            prisma.task.count({
                where: { organizationId, assigneeId: userId, status: "ASSIGNED" },
            }),
            prisma.task.count({
                where: {
                    organizationId,
                    assigneeId: userId,
                    status: { in: ["ACCEPTED", "IN_PROGRESS", "REWORK"] },
                },
            }),
            prisma.task.count({
                where: { organizationId, assigneeId: userId, status: "UNDER_REVIEW" },
            }),
            prisma.task.count({
                where: { organizationId, assigneeId: userId, status: "COMPLETED" },
            }),
            prisma.creditTransaction.aggregate({
                where: { organizationId, employeeId: userId },
                _sum: { creditAmount: true, monetaryValuePaise: true },
            }),
        ]);
        res.json({
            stats: {
                assignedCount,
                activeCount,
                pendingReviewCount,
                completedCount,
                approvedCredits: ledgerAgg._sum.creditAmount ?? 0,
                approvedMonetaryPaise: ledgerAgg._sum.monetaryValuePaise ?? 0,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
