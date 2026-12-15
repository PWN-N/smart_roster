
import { z } from "zod";

export const createAssignmentSchema = z.object({
  employeeId: z.string().min(1),
  brandId: z.string().min(1),
  processId: z.string().min(1),
  isPrimary: z.boolean().optional().default(false),
  priority: z.number().int().min(1).max(5).optional().default(1),
});

export const updateAssignmentSchema = z.object({
  isActive: z.boolean().optional(),
  isPrimary: z.boolean().optional(),
  priority: z.number().int().min(1).max(5).optional(),
});
