import express from "express";
import cookieParser from "cookie-parser";
import { corsMiddleware, securityHeaders } from "./middleware/security.js";
import { errorHandler } from "./middleware/error-handler.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
export function createApp() {
    const app = express();
    app.set("trust proxy", 1);
    app.use(securityHeaders);
    app.use(corsMiddleware);
    app.use(express.json({ limit: "1mb" }));
    app.use(cookieParser());
    app.use("/api/v1/health", healthRouter);
    app.use("/api/v1/auth", authRouter);
    app.use("/api/v1/dashboard", dashboardRouter);
    app.use((_req, res) => {
        res.status(404).json({ error: "Endpoint not found", code: "NOT_FOUND" });
    });
    app.use(errorHandler);
    return app;
}
