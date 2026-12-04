import { env } from "../../config/env.js";
import { SESSION_COOKIE_NAME } from "../../middleware/auth.js";
import { authService } from "./auth.service.js";
import { loginSchema } from "./auth.validator.js";
function cookieOptions(expires) {
    return {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        ...(expires ? { expires } : {}),
    };
}
export const authController = {
    async login(req, res, next) {
        try {
            const input = loginSchema.parse(req.body);
            const result = await authService.login(input, {
                ipAddress: req.ip,
                userAgent: req.get("user-agent") ?? undefined,
            });
            res.cookie(SESSION_COOKIE_NAME, result.rawToken, cookieOptions(result.expiresAt));
            res.status(200).json({ user: result.user });
        }
        catch (err) {
            next(err);
        }
    },
    async logout(req, res, next) {
        try {
            if (req.auth) {
                await authService.logout(req.auth);
            }
            res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
            res.status(200).json({ ok: true });
        }
        catch (err) {
            next(err);
        }
    },
    async me(req, res, next) {
        try {
            const user = await authService.getCurrentUser(req.auth);
            res.status(200).json({ user });
        }
        catch (err) {
            next(err);
        }
    },
    async revokeAll(req, res, next) {
        try {
            await authService.revokeAllSessions(req.auth);
            res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
            res.status(200).json({ ok: true });
        }
        catch (err) {
            next(err);
        }
    },
};
