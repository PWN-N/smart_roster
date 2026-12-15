
import { z } from "zod";

const ruleFields = {
  name: z.string().trim().min(2).max(100),
  scope: z.enum(["COMPANY", "POD", "BRAND", "PROCESS"]),
  podId: z.string().min(1).nullable().optional(),
  brandId: z.string().min(1).nullable().optional(),
  processId: z.string().min(1).nullable().optional(),

  maxConsecutiveWorkDays: z.number().int().min(1).max(31).nullable().optional(),
  maxAssignmentsPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  maxAssignmentsPerDay: z.number().int().min(1).max(10).nullable().optional(),
  minDaysOffPerWeek: z.number().int().min(0).max(7).nullable().optional(),

  respectPreferences: z.boolean().optional(),
  allowPreferenceOverrides: z.boolean().optional(),
  isActive: z.boolean().optional(),

  effectiveFrom: z.iso.date().nullable().optional(),
  effectiveTo: z.iso.date().nullable().optional(),
};

function validateRuleScope(
  data: {
    scope: "COMPANY" | "POD" | "BRAND" | "PROCESS";
    podId?: string | null;
    brandId?: string | null;
    processId?: string | null;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
  },
  ctx: z.RefinementCtx
) {
  if (data.scope === "COMPANY" && (data.podId || data.brandId || data.processId)) {
    ctx.addIssue({
      code: "custom",
      message: "Company rules cannot target a Pod, Brand or Process",
      path: ["scope"],
    });
  }

  if (data.scope === "POD" && (!data.podId || data.brandId || data.processId)) {
    ctx.addIssue({
      code: "custom",
      message: "Pod scope requires only podId",
      path: ["podId"],
    });
  }

  if (data.scope === "BRAND" && (!data.brandId || data.podId || data.processId)) {
    ctx.addIssue({
      code: "custom",
      message: "Brand scope requires only brandId",
      path: ["brandId"],
    });
  }

  if (data.scope === "PROCESS" && (!data.processId || data.podId || data.brandId)) {
    ctx.addIssue({
      code: "custom",
      message: "Process scope requires only processId",
      path: ["processId"],
    });
  }

  if (
    data.effectiveFrom &&
    data.effectiveTo &&
    data.effectiveTo < data.effectiveFrom
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Effective end date cannot be before start date",
      path: ["effectiveTo"],
    });
  }
}

export const createSchedulingRuleSchema = z.object(ruleFields)
  .superRefine(validateRuleScope)
  .refine(
    (data) =>
      data.maxAssignmentsPerDay === undefined ||
      data.maxAssignmentsPerWeek === undefined ||
      data.maxAssignmentsPerDay <= data.maxAssignmentsPerWeek,
    {
      message: "Daily maximum cannot exceed weekly maximum",
      path: ["maxAssignmentsPerDay"],
    }
  );

export const updateSchedulingRuleSchema = z.object({
  name: ruleFields.name.optional(),
  maxConsecutiveWorkDays: ruleFields.maxConsecutiveWorkDays,
  maxAssignmentsPerWeek: ruleFields.maxAssignmentsPerWeek,
  maxAssignmentsPerDay: ruleFields.maxAssignmentsPerDay,
  minDaysOffPerWeek: ruleFields.minDaysOffPerWeek,
  respectPreferences: z.boolean().optional(),
  allowPreferenceOverrides: z.boolean().optional(),
  isActive: z.boolean().optional(),
  effectiveFrom: ruleFields.effectiveFrom,
  effectiveTo: ruleFields.effectiveTo,
});
