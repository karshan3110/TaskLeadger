import { Router } from "express";
import pkg from "@prisma/client";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { projectService } from "./project.service.js";
const { Role } = pkg;
export const projectRouter = Router();
projectRouter.use(requireAuth);
projectRouter.get("/", async (req, res, next) => {
    try {
        const result = await projectService.list(req.auth, {
            q: typeof req.query.q === "string" ? req.query.q : undefined,
            teamId: typeof req.query.teamId === "string" ? req.query.teamId : undefined,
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
projectRouter.post("/", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const project = await projectService.create(req.auth, req.body);
        res.status(201).json({ project });
    }
    catch (err) {
        next(err);
    }
});
projectRouter.get("/:id", async (req, res, next) => {
    try {
        const project = await projectService.getById(req.auth, String(req.params.id));
        res.json({ project });
    }
    catch (err) {
        next(err);
    }
});
projectRouter.patch("/:id", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const project = await projectService.update(req.auth, String(req.params.id), req.body);
        res.json({ project });
    }
    catch (err) {
        next(err);
    }
});
projectRouter.post("/:id/archive", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const project = await projectService.archive(req.auth, String(req.params.id));
        res.json({ project });
    }
    catch (err) {
        next(err);
    }
});
