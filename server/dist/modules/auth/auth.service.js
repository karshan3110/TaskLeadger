import crypto from "crypto";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";
import { verifyPassword } from "../../utils/password.js";
import { hashSessionToken } from "../../middleware/auth.js";
import { authRepository } from "./auth.repository.js";
export const authService = {
    async login(input, meta) {
        const user = await authRepository.findUserByEmail(input.email);
        if (!user || !user.isActive || !user.organization.isActive) {
            throw new AppError("Invalid credentials or inactive account", 401, "INVALID_CREDENTIALS");
        }
        const valid = await verifyPassword(input.password, user.passwordHash);
        if (!valid) {
            await authRepository.recordAuditEvent({
                organizationId: user.organizationId,
                actorId: user.id,
                action: "AUTH_LOGIN_FAILED",
                entityType: "User",
                entityId: user.id,
                metadata: { reason: "invalid_password" },
                ipAddress: meta.ipAddress ?? null,
            });
            throw new AppError("Invalid credentials or inactive account", 401, "INVALID_CREDENTIALS");
        }
        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = hashSessionToken(rawToken);
        const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);
        await authRepository.createSessionAndUpdateLogin({
            userId: user.id,
            organizationId: user.organizationId,
            tokenHash,
            sessionVersion: user.sessionVersion,
            expiresAt,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
        });
        return {
            rawToken,
            expiresAt,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                organizationId: user.organizationId,
                organizationName: user.organization.name,
            },
        };
    },
    async logout(ctx) {
        await authRepository.revokeSession(ctx.sessionId);
        await authRepository.recordAuditEvent({
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            action: "AUTH_LOGOUT",
            entityType: "User",
            entityId: ctx.userId,
        });
    },
    async revokeAllSessions(ctx) {
        await authRepository.revokeAllUserSessions(ctx.userId);
        await authRepository.recordAuditEvent({
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            action: "AUTH_SESSIONS_REVOKED",
            entityType: "User",
            entityId: ctx.userId,
        });
    },
    async getCurrentUser(ctx) {
        const unreadNotifications = await authRepository.countUnreadNotifications(ctx.userId);
        return {
            id: ctx.userId,
            email: ctx.email,
            name: ctx.name,
            role: ctx.role,
            organizationId: ctx.organizationId,
            organizationName: ctx.organizationName,
            unreadNotifications,
        };
    },
};
