
import { z } from "zod";

export const createPodSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().optional(),
  leadEmployeeId: z.string().optional(),
});

export const updatePodSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().optional(),
  leadEmployeeId: z.string().nullable().optional(),
});

export const updatePodMembersSchema = z.object({
  employeeIds: z.array(z.string()).min(1),
});
