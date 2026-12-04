import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import { SESSION_COOKIE_NAME } from "../../middleware/auth.js";
import { authService } from "./auth.service.js";
import { loginSchema } from "./auth.validator.js";

function cookieOptions(expires?: Date) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(expires ? { expires } : {}),
  };
}

export const authController = {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = loginSchema.parse(req.body);
      const result = await authService.login(input, {
        ipAddress: req.ip,
        userAgent: req.get("user-agent") ?? undefined,
      });

      res.cookie(
        SESSION_COOKIE_NAME,
        result.rawToken,
        cookieOptions(result.expiresAt)
      );
      res.status(200).json({ user: result.user });
    } catch (err) {
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.auth) {
        await authService.logout(req.auth);
      }
      res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.getCurrentUser(req.auth!);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  },

  async revokeAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      await authService.revokeAllSessions(req.auth!);
      res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
};
