import express from "express";
import cookieParser from "cookie-parser";
import { corsMiddleware, csrfOriginCheck, securityHeaders, } from "./middleware/security.js";
import { errorHandler } from "./middleware/error-handler.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { userRouter } from "./modules/users/user.routes.js";
import { departmentRouter } from "./modules/departments/department.routes.js";
import { teamRouter } from "./modules/teams/team.routes.js";
import { projectRouter } from "./modules/projects/project.routes.js";
export function createApp() {
    const app = express();
    app.set("trust proxy", 1);
    app.use(securityHeaders);
    app.use(corsMiddleware);
    app.use(express.json({ limit: "1mb" }));
    app.use(cookieParser());
    app.use(csrfOriginCheck);
    app.use("/api/v1/health", healthRouter);
    app.use("/api/v1/auth", authRouter);
    app.use("/api/v1/dashboard", dashboardRouter);
    app.use("/api/v1/users", userRouter);
    app.use("/api/v1/departments", departmentRouter);
    app.use("/api/v1/teams", teamRouter);
    app.use("/api/v1/projects", projectRouter);
    app.use((_req, res) => {
        res.status(404).json({ error: "Endpoint not found", code: "NOT_FOUND" });
    });
    app.use(errorHandler);
    return app;
}
