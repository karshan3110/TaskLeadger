import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import pkg from "@prisma/client";
import type { Role as RoleType } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";

const { Role } = pkg;

export const SESSION_COOKIE_NAME = "tl_session";

export interface AuthContext {
  sessionId: string;
  userId: string;
  organizationId: string;
  organizationName: string;
  role: RoleType;
  email: string;
  name: string;
  sessionVersion: number;
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthContext;
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!rawToken) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }

    const tokenHash = hashSessionToken(rawToken);
    const session = await prisma.userSession.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            organizationId: true,
            email: true,
            name: true,
            role: true,
            isActive: true,
            sessionVersion: true,
            organization: {
              select: { name: true, isActive: true },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt !== null) {
      throw new AppError("Session is invalid or revoked", 401, "UNAUTHORIZED");
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      throw new AppError("Session has expired", 401, "SESSION_EXPIRED");
    }

    if (!session.user.isActive || !session.user.organization.isActive) {
      throw new AppError(
        "Account or organization is inactive",
        401,
        "ACCOUNT_INACTIVE"
      );
    }

    if (session.sessionVersion !== session.user.sessionVersion) {
      throw new AppError("Session has been revoked", 401, "SESSION_REVOKED");
    }

    req.auth = {
      sessionId: session.id,
      userId: session.user.id,
      organizationId: session.user.organizationId,
      organizationName: session.user.organization.name,
      role: session.user.role,
      email: session.user.email,
      name: session.user.name,
      sessionVersion: session.user.sessionVersion,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(allowedRoles: RoleType[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
      return;
    }
    if (!allowedRoles.includes(req.auth.role)) {
      next(new AppError("Insufficient role permissions", 403, "FORBIDDEN"));
      return;
    }
    next();
  };
}

export function assertOrganizationAccess(
  ctx: AuthContext,
  resourceOrganizationId: string
): void {
  if (ctx.organizationId !== resourceOrganizationId) {
    throw new AppError("Cross-organization access denied", 403, "FORBIDDEN");
  }
}

export async function assertTeamAccess(
  ctx: AuthContext,
  teamId: string,
  requireManager = false
): Promise<void> {
  if (ctx.role === Role.ADMIN) {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { organizationId: true },
    });
    if (!team) {
      throw new AppError("Team not found", 404, "NOT_FOUND");
    }
    assertOrganizationAccess(ctx, team.organizationId);
    return;
  }

  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: ctx.userId } },
    include: { team: { select: { organizationId: true } } },
  });

  if (!membership) {
    throw new AppError("Team access denied", 403, "FORBIDDEN");
  }
  assertOrganizationAccess(ctx, membership.team.organizationId);

  if (requireManager && membership.role !== "MANAGER") {
    throw new AppError("Team manager permissions required", 403, "FORBIDDEN");
  }
}
