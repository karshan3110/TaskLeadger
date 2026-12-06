import { Router } from "express";
import pkg from "@prisma/client";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { departmentService } from "./department.service.js";
const { Role } = pkg;
export const departmentRouter = Router();
departmentRouter.use(requireAuth);
departmentRouter.get("/", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const result = await departmentService.list(req.auth, {
            q: typeof req.query.q === "string" ? req.query.q : undefined,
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
departmentRouter.post("/", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const department = await departmentService.create(req.auth, req.body);
        res.status(201).json({ department });
    }
    catch (err) {
        next(err);
    }
});
departmentRouter.get("/:id", requireRole([Role.ADMIN, Role.MANAGER]), async (req, res, next) => {
    try {
        const department = await departmentService.getById(req.auth, String(req.params.id));
        res.json({ department });
    }
    catch (err) {
        next(err);
    }
});
departmentRouter.patch("/:id", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const department = await departmentService.update(req.auth, String(req.params.id), req.body);
        res.json({ department });
    }
    catch (err) {
        next(err);
    }
});
departmentRouter.post("/:id/archive", requireRole([Role.ADMIN]), async (req, res, next) => {
    try {
        const department = await departmentService.archive(req.auth, String(req.params.id));
        res.json({ department });
    }
    catch (err) {
        next(err);
    }
});
