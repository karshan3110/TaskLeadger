import type { NextFunction, Request, Response } from "express";
import { userService } from "./user.service.js";

export const userController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await userService.list(req.auth!, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.getById(req.auth!, String(req.params.id));
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.create(req.auth!, req.body);
      res.status(201).json({ user });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.update(
        req.auth!,
        String(req.params.id),
        req.body
      );
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },

  async activate(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.activate(req.auth!, String(req.params.id));
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },

  async deactivate(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.deactivate(
        req.auth!,
        String(req.params.id)
      );
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.resetPassword(
        req.auth!,
        String(req.params.id),
        req.body
      );
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },

  async revokeSessions(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.revokeSessions(
        req.auth!,
        String(req.params.id)
      );
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },
};
