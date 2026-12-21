import { z } from "zod";

export const registerSchema = z.object({
  name: z.string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name cannot exceed 80 characters"),

  email: z.string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email"),

  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long")
}).strict();


export const loginSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email"),

  password: z.string()
    .min(1, "Password is required")
}).strict();


export const updateProfileSchema = z.object({
  name: z.string()
    .trim()
    .min(1, "Name cannot be empty")
    .max(80, "Name is too long")
    .optional(),

  email: z.string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email")
    .optional()
})
.strict()
.refine(
  (data) => data.name !== undefined || data.email !== undefined,
  { message: "Provide at least one field to update" }
);