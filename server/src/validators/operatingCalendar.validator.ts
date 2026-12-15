
import { z } from "zod";

const weekdaySchema = z.enum([
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
]);

const operatingDayRuleSchema = z.object({
  weekday: weekdaySchema,
  isOperating: z.boolean(),
  minimumStaff: z.number().int().min(0),
}).superRefine((rule, ctx) => {
  if (rule.isOperating && rule.minimumStaff < 1) {
    ctx.addIssue({
      code: "custom",
      message: "Operating days must have at least one staff member",
      path: ["minimumStaff"],
    });
  }

  if (!rule.isOperating && rule.minimumStaff !== 0) {
    ctx.addIssue({
      code: "custom",
      message: "Non-operating days must have minimumStaff set to 0",
      path: ["minimumStaff"],
    });
  }
});

export const createOperatingCalendarSchema = z.object({
  name: z.string().trim().min(2).max(100),

  brandId: z.string().min(1),
  processId: z.string().min(1),

  dayRules: z.array(operatingDayRuleSchema)
    .length(7, "Exactly seven weekday rules are required")
    .superRefine((rules, ctx) => {
      const weekdays = rules.map((rule) => rule.weekday);

      if (new Set(weekdays).size !== 7) {
        ctx.addIssue({
          code: "custom",
          message: "Each weekday must appear exactly once",
        });
      }
    }),
});

export type CreateOperatingCalendarInput = z.infer<
  typeof createOperatingCalendarSchema
>;
