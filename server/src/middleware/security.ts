import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

export const securityHeaders = helmet({
  crossOriginResourcePolicy: { policy: "same-site" },
});

export const corsMiddleware = cors({
  origin: env.CLIENT_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "X-Requested-With"],
});

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Defense-in-depth CSRF check for cookie-authenticated state-changing requests.
 */
export function csrfOriginCheck(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.get("origin");
  if (origin && origin !== env.CLIENT_ORIGIN) {
    next(new AppError("Invalid request origin", 403, "CSRF_ORIGIN_MISMATCH"));
    return;
  }

  next();
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Too many login attempts. Please try again later.",
    code: "RATE_LIMITED",
  },
});
