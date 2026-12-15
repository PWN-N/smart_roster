
import { z } from "zod";

export const createEmployeeSchema = z.object({
  employeeCode: z.string().min(2),
  firstName: z.string().min(2),
  lastName: z.string().min(1),
  email: z.email(),
  phone: z.string().optional(),
  podId: z.string().optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();
