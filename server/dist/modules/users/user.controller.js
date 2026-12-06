import { userService } from "./user.service.js";
export const userController = {
    async list(req, res, next) {
        try {
            const result = await userService.list(req.auth, req.query);
            res.json(result);
        }
        catch (err) {
            next(err);
        }
    },
    async getById(req, res, next) {
        try {
            const user = await userService.getById(req.auth, String(req.params.id));
            res.json({ user });
        }
        catch (err) {
            next(err);
        }
    },
    async create(req, res, next) {
        try {
            const user = await userService.create(req.auth, req.body);
            res.status(201).json({ user });
        }
        catch (err) {
            next(err);
        }
    },
    async update(req, res, next) {
        try {
            const user = await userService.update(req.auth, String(req.params.id), req.body);
            res.json({ user });
        }
        catch (err) {
            next(err);
        }
    },
    async activate(req, res, next) {
        try {
            const user = await userService.activate(req.auth, String(req.params.id));
            res.json({ user });
        }
        catch (err) {
            next(err);
        }
    },
    async deactivate(req, res, next) {
        try {
            const user = await userService.deactivate(req.auth, String(req.params.id));
            res.json({ user });
        }
        catch (err) {
            next(err);
        }
    },
    async resetPassword(req, res, next) {
        try {
            const user = await userService.resetPassword(req.auth, String(req.params.id), req.body);
            res.json({ user });
        }
        catch (err) {
            next(err);
        }
    },
    async revokeSessions(req, res, next) {
        try {
            const user = await userService.revokeSessions(req.auth, String(req.params.id));
            res.json({ user });
        }
        catch (err) {
            next(err);
        }
    },
};
