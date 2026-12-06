import { z } from "zod";
import pkg from "@prisma/client";
const { Role } = pkg;
export const createUserSchema = z.object({
    employeeCode: z
        .string()
        .trim()
        .toUpperCase()
        .min(2)
        .max(30)
        .regex(/^[A-Z0-9-]+$/, "Employee ID must be alphanumeric with hyphens"),
    name: z.string().trim().min(2).max(100),
    email: z.string().email().trim().toLowerCase(),
    password: z.string().min(8).max(128),
    role: z.nativeEnum(Role),
    departmentId: z.string().cuid().nullable().optional(),
    teamId: z.string().cuid().nullable().optional(),
    reportingManagerId: z.string().cuid().nullable().optional(),
    jobTitle: z.string().trim().max(100).optional(),
    joiningDate: z.string().datetime().nullable().optional(),
    mustChangePassword: z.boolean().default(true),
    isActive: z.boolean().default(true),
    wipLimit: z.number().int().min(1).max(10).default(2),
});
export const updateUserSchema = z.object({
    employeeCode: z
        .string()
        .trim()
        .toUpperCase()
        .min(2)
        .max(30)
        .regex(/^[A-Z0-9-]+$/)
        .optional(),
    name: z.string().trim().min(2).max(100).optional(),
    role: z.nativeEnum(Role).optional(),
    departmentId: z.string().cuid().nullable().optional(),
    reportingManagerId: z.string().cuid().nullable().optional(),
    jobTitle: z.string().trim().max(100).nullable().optional(),
    joiningDate: z.string().datetime().nullable().optional(),
    wipLimit: z.number().int().min(1).max(10).optional(),
});
export const resetPasswordSchema = z.object({
    newPassword: z.string().min(8).max(128),
    mustChangePassword: z.boolean().default(true),
});
export const listUsersQuerySchema = z.object({
    q: z.string().trim().optional(),
    role: z.nativeEnum(Role).optional(),
    departmentId: z.string().cuid().optional(),
    teamId: z.string().cuid().optional(),
    status: z.enum(["active", "inactive"]).optional(),
    sortBy: z.enum(["createdAt", "name", "email", "role"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
});
