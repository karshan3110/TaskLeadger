import { Router } from "express";
import pkg from "@prisma/client";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { userController } from "./user.controller.js";

const { Role } = pkg;

export const userRouter = Router();

userRouter.use(requireAuth);

userRouter.get("/", requireRole([Role.ADMIN, Role.MANAGER]), userController.list);
userRouter.post("/", requireRole([Role.ADMIN]), userController.create);
userRouter.get("/:id", userController.getById);
userRouter.patch("/:id", requireRole([Role.ADMIN]), userController.update);
userRouter.post("/:id/activate", requireRole([Role.ADMIN]), userController.activate);
userRouter.post("/:id/deactivate", requireRole([Role.ADMIN]), userController.deactivate);
userRouter.post("/:id/reset-password", requireRole([Role.ADMIN]), userController.resetPassword);
userRouter.post("/:id/revoke-sessions", requireRole([Role.ADMIN]), userController.revokeSessions);
