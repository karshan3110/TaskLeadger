import pkg from "@prisma/client";
import type { Prisma as PrismaTypes } from "@prisma/client";
import { prisma } from "../../db/prisma.js";

const { Prisma } = pkg;

export const authRepository = {
  findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: {
        organization: { select: { id: true, name: true, isActive: true } },
      },
    });
  },

  createSessionAndUpdateLogin(params: {
    userId: string;
    organizationId: string;
    tokenHash: string;
    sessionVersion: number;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: params.userId },
        data: { lastLoginAt: new Date() },
      });

      const session = await tx.userSession.create({
        data: {
          userId: params.userId,
          organizationId: params.organizationId,
          tokenHash: params.tokenHash,
          sessionVersion: params.sessionVersion,
          expiresAt: params.expiresAt,
          ipAddress: params.ipAddress ?? null,
          userAgent: params.userAgent ?? null,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: params.organizationId,
          actorId: params.userId,
          action: "AUTH_LOGIN_SUCCESS",
          entityType: "User",
          entityId: params.userId,
          ipAddress: params.ipAddress ?? null,
        },
      });

      return session;
    });
  },

  recordAuditEvent(data: {
    organizationId: string;
    actorId?: string | null;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: PrismaTypes.InputJsonValue;
    ipAddress?: string | null;
  }) {
    return prisma.auditLog.create({
      data: {
        organizationId: data.organizationId,
        actorId: data.actorId ?? null,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        metadata: data.metadata ?? Prisma.JsonNull,
        ipAddress: data.ipAddress ?? null,
      },
    });
  },

  revokeSession(sessionId: string) {
    return prisma.userSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  revokeAllUserSessions(userId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { sessionVersion: { increment: 1 } },
      });
      await tx.userSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
  },

  countUnreadNotifications(userId: string) {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  },
};
