import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { loginRateLimiter } from "../../middleware/security.js";
import { authController } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/login", loginRateLimiter, authController.login);
authRouter.post("/logout", requireAuth, authController.logout);
authRouter.get("/me", requireAuth, authController.me);
authRouter.post("/revoke-all", requireAuth, authController.revokeAll);
