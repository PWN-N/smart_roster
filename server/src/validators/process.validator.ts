
import { z } from "zod";

export const createProcessSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(30).toUpperCase(),
  description: z.string().trim().optional(),
});

export const updateProcessSchema = createProcessSchema.partial().extend({
  isActive: z.boolean().optional(),
});
