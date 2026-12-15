
import { z } from "zod";

const preferenceFields = {
  employeeId: z.string().min(1),
  type: z.enum([
    "PREFERRED_DAY_OFF",
    "PREFERRED_WORK_DAY",
    "PREFERRED_BRAND",
    "PREFERRED_PROCESS",
  ]),
  weekday: z.enum([
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ]).nullable().optional(),
  date: z.iso.date().nullable().optional(),
  brandId: z.string().min(1).nullable().optional(),
  processId: z.string().min(1).nullable().optional(),
  weight: z.number().int().min(1).max(5).optional(),
};

function validatePreference(
  data: {
    type:
      | "PREFERRED_DAY_OFF"
      | "PREFERRED_WORK_DAY"
      | "PREFERRED_BRAND"
      | "PREFERRED_PROCESS";
    weekday?: string | null;
    date?: string | null;
    brandId?: string | null;
    processId?: string | null;
  },
  ctx: z.RefinementCtx
) {
  const hasDay = Boolean(data.weekday || data.date);

  if (
    data.type === "PREFERRED_DAY_OFF" ||
    data.type === "PREFERRED_WORK_DAY"
  ) {
    if (!hasDay || data.brandId || data.processId) {
      ctx.addIssue({
        code: "custom",
        message: "Day preferences require a weekday or date only",
      });
    }
  }

  if (data.type === "PREFERRED_BRAND") {
    if (!data.brandId || data.weekday || data.date || data.processId) {
      ctx.addIssue({
        code: "custom",
        message: "Preferred Brand requires only brandId",
        path: ["brandId"],
      });
    }
  }

  if (data.type === "PREFERRED_PROCESS") {
    if (!data.processId || data.weekday || data.date || data.brandId) {
      ctx.addIssue({
        code: "custom",
        message: "Preferred Process requires only processId",
        path: ["processId"],
      });
    }
  }
}

export const createEmployeePreferenceSchema = z.object(preferenceFields)
  .superRefine(validatePreference);

export const updateEmployeePreferenceSchema = z.object({
  weight: z.number().int().min(1).max(5).optional(),
  isActive: z.boolean().optional(),
});
