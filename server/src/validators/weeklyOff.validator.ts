
import { z } from "zod";

export const createWeeklyOffSchema = z.object({
  employeeId: z.string().min(1),
  weekday: z.enum([
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ]),
  effectiveFrom: z.iso.date(),
  effectiveTo: z.iso.date().nullable().optional(),
}).refine(
  (data) =>
    !data.effectiveTo || data.effectiveTo >= data.effectiveFrom,
  {
    message: "Effective end date cannot be before start date",
    path: ["effectiveTo"],
  }
);

export const updateWeeklyOffSchema = z.object({
  weekday: z.enum([
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ]).optional(),
  effectiveFrom: z.iso.date().optional(),
  effectiveTo: z.iso.date().nullable().optional(),
});
