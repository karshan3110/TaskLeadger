import { Router } from "express";
import pkg from "@prisma/client";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { teamService } from "./team.service.js";
const { Role } = pkg;
export const teamRouter = Router();
teamRouter.use(requireAuth);
teamRouter.get("/", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const result = await teamService.list(req.auth, {
            q: typeof req.query.q === "string" ? req.query.q : undefined,
            departmentId: typeof req.query.departmentId === "string" ? req.query.departmentId : undefined,
            status: typeof req.query.status === "string" ? req.query.status : undefined,
            page: req.query.page ? Number(req.query.page) : 1,
            pageSize: req.query.pageSize ? Number(req.query.pageSize) : 20,
        });
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
teamRouter.post("/", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const team = await teamService.create(req.auth, req.body);
        res.status(201).json({ team });
    }
    catch (err) {
        next(err);
    }
});
teamRouter.get("/:id", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const team = await teamService.getById(req.auth, String(req.params.id));
        res.json({ team });
    }
    catch (err) {
        next(err);
    }
});
teamRouter.patch("/:id", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const team = await teamService.update(req.auth, String(req.params.id), req.body);
        res.json({ team });
    }
    catch (err) {
        next(err);
    }
});
teamRouter.get("/:id/members", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const members = await teamService.getMembers(req.auth, String(req.params.id));
        res.json({ items: members });
    }
    catch (err) {
        next(err);
    }
});
teamRouter.post("/:id/members", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const member = await teamService.assignMember(req.auth, String(req.params.id), req.body);
        res.status(201).json({ member });
    }
    catch (err) {
        next(err);
    }
});
teamRouter.delete("/:id/members/:userId", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        await teamService.removeMember(req.auth, String(req.params.id), String(req.params.userId));
        res.json({ ok: true });
    }
    catch (err) {
        next(err);
    }
});
teamRouter.post("/:id/archive", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const team = await teamService.archive(req.auth, String(req.params.id));
        res.json({ team });
    }
    catch (err) {
        next(err);
    }
});
