import { ZodError } from "zod";
import { AppError } from "../utils/errors.js";
import { log } from "../config/logger.js";
export function errorHandler(err, _req, res, _next) {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            error: err.message,
            code: err.code,
        });
        return;
    }
    if (err instanceof ZodError) {
        res.status(400).json({
            error: "Validation failed",
            code: "VALIDATION_ERROR",
            details: err.issues.map((i) => ({
                path: i.path.join("."),
                message: i.message,
            })),
        });
        return;
    }
    if (err instanceof Error && "code" in err) {
        const prismaErr = err;
        if (prismaErr.code === "P2002") {
            res.status(409).json({
                error: "A record with this unique value already exists",
                code: "CONFLICT",
            });
            return;
        }
        if (prismaErr.code === "P2025") {
            res.status(404).json({
                error: "Record not found",
                code: "NOT_FOUND",
            });
            return;
        }
    }
    log("error", "Unhandled server error", {
        message: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({
        error: "Internal server error",
        code: "INTERNAL_ERROR",
    });
}
