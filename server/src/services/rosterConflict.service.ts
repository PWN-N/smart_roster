import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { createHash } from "node:crypto";

const weekday = (date: Date) => date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }).toUpperCase();
const dayKey = (date: Date) => date.toISOString().slice(0, 10);
type Finding = { employeeId?: string; assignmentId?: string; brandId?: string; processId?: string; date?: Date; code: string; severity?: "INFO" | "WARNING" | "ERROR"; message: string };
const conflictKey = (c: Pick<Finding, "code" | "date" | "employeeId" | "assignmentId" | "brandId" | "processId">) => createHash("sha256").update(JSON.stringify([c.code, c.date ? dayKey(c.date) : "", c.employeeId ?? "", c.assignmentId ?? "", c.brandId ?? "", c.processId ?? ""])).digest("hex");

/** Reconciles current findings with stored conflicts, resolving stale records instead of deleting history. */
export async function detectRosterConflicts(rosterId: string, options: { client?: Prisma.TransactionClient; persist?: boolean } = {}) {
  const db = options.client ?? prisma;
  const roster = await db.roster.findUnique({
    where: { id: rosterId },
    include: { entries: { include: { assignment: { include: { employee: true, brand: true, process: true } } }, orderBy: { date: "asc" } } },
  });
  if (!roster) return null;

  const start = new Date(Date.UTC(roster.year, roster.month - 1, 1));
  const end = new Date(Date.UTC(roster.year, roster.month, 0));
  const previousMonth = roster.month === 1 ? { year: roster.year - 1, month: 12 } : { year: roster.year, month: roster.month - 1 };
  const nextMonth = roster.month === 12 ? { year: roster.year + 1, month: 1 } : { year: roster.year, month: roster.month + 1 };
  const [leaves, weeklyOffs, calendars, rules, compOffs, existing, eligibleAssignments] = await Promise.all([
    db.leave.findMany({ where: { status: "APPROVED", startDate: { lte: end }, endDate: { gte: start } } }),
    db.weeklyOff.findMany({ where: { effectiveFrom: { lte: end }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: start } }] } }),
    db.operatingCalendar.findMany({ where: { isActive: true, brand: { isActive: true }, process: { isActive: true } }, include: { dayRules: true, exceptions: true } }),
    db.schedulingRule.findMany({ where: { isActive: true, OR: [{ effectiveFrom: null }, { effectiveFrom: { lte: end } }], AND: [{ OR: [{ effectiveTo: null }, { effectiveTo: { gte: start } }] }] } }),
    db.compOff.findMany({ where: { OR: [{ usedDate: { gte: start, lte: end } }, { expiryDate: { gte: start, lte: end } }] } }),
    db.rosterConflict.findMany({ where: { rosterId } }),
    db.employeeAssignment.findMany({ where: { isActive: true, employee: { status: "ACTIVE" }, brand: { isActive: true }, process: { isActive: true } }, select: { employeeId: true, brandId: true, processId: true } }),
  ]);
  const adjacentRosters = await db.roster.findMany({ where: { status: "PUBLISHED", OR: [previousMonth, nextMonth] }, include: { entries: { where: { status: "SCHEDULED" }, include: { assignment: { select: { employeeId: true } } } } } });
  const contextDays = new Set(adjacentRosters.flatMap((r) => r.entries.map((e) => `${e.assignment.employeeId}|${dayKey(e.date)}`)));
  const contextCoveredMonths = new Set(adjacentRosters.map((r) => `${r.year}-${String(r.month).padStart(2, "0")}`));
  const findings: Finding[] = [];
  const add = (f: Finding) => findings.push(f);
  for (const adjacent of [previousMonth, nextMonth]) {
    const monthKey = `${adjacent.year}-${String(adjacent.month).padStart(2, "0")}`;
    if (!contextCoveredMonths.has(monthKey)) add({ date: monthKey === `${previousMonth.year}-${String(previousMonth.month).padStart(2, "0")}` ? start : end, code: "ADJACENT_ROSTER_CONTEXT_MISSING", severity: "WARNING", message: `No published roster is available for adjacent month ${monthKey}; cross-month workload limits cannot be fully verified.` });
  }
  const activeEntries = roster.entries.filter((e) => e.status === "SCHEDULED");
  const byEmployeeDate = new Map<string, typeof activeEntries>();
  const byPairDate = new Map<string, typeof activeEntries>();
  const employeeDays = new Map<string, Set<string>>();
  for (const entry of activeEntries) {
    const { assignment } = entry;
    const keyDate = dayKey(entry.date);
    const employeeId = assignment.employeeId;
    const eKey = `${employeeId}|${keyDate}`;
    byEmployeeDate.set(eKey, [...(byEmployeeDate.get(eKey) ?? []), entry]);
    const pairKey = `${assignment.brandId}|${assignment.processId}|${keyDate}`;
    byPairDate.set(pairKey, [...(byPairDate.get(pairKey) ?? []), entry]);
    employeeDays.set(employeeId, (employeeDays.get(employeeId) ?? new Set()).add(keyDate));
    if (assignment.employee.status !== "ACTIVE") add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "EMPLOYEE_INACTIVE", message: "Inactive employee is scheduled." });
    if (!assignment.isActive) add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "INACTIVE_ASSIGNMENT", message: "Inactive employee assignment is scheduled." });
    if (!assignment.brand.isActive) add({ employeeId, assignmentId: assignment.id, brandId: assignment.brandId, processId: assignment.processId, date: entry.date, code: "INACTIVE_BRAND", message: "An inactive brand is scheduled." });
    if (!assignment.process.isActive) add({ employeeId, assignmentId: assignment.id, brandId: assignment.brandId, processId: assignment.processId, date: entry.date, code: "INACTIVE_PROCESS", message: "An inactive process is scheduled." });
    if (leaves.some((l) => l.employeeId === employeeId && entry.date >= l.startDate && entry.date <= l.endDate)) add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "EMPLOYEE_ON_APPROVED_LEAVE", message: "Employee is scheduled during approved leave." });
    if (weeklyOffs.some((w) => w.employeeId === employeeId && w.weekday === weekday(entry.date) && entry.date >= w.effectiveFrom && (!w.effectiveTo || entry.date <= w.effectiveTo))) add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "EMPLOYEE_WEEKLY_OFF", message: "Employee is scheduled on an effective weekly off." });
    const calendar = calendars.find((c) => c.brandId === assignment.brandId && c.processId === assignment.processId);
    if (!calendar) add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "MISSING_OPERATING_CALENDAR", message: "No active operating calendar exists for this Brand and Process." });
    else {
      const exception = calendar.exceptions.find((x) => dayKey(x.date) === keyDate);
      const rule = calendar.dayRules.find((x) => x.weekday === weekday(entry.date));
      if (!exception && !rule) add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "MISSING_OPERATING_RULE", message: "No operating rule exists for this weekday." });
      else if ((exception ? !exception.isOperatingDay : !rule!.isOperating)) add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "NON_OPERATING_DAY", message: "Employee is scheduled on a non-operating day." });
    }
    const usedCompOff = compOffs.find((c) => c.employeeId === employeeId && c.status === "USED" && c.usedDate && dayKey(c.usedDate) === keyDate);
    if (usedCompOff) add({ employeeId, assignmentId: assignment.id, date: entry.date, code: "COMPOFF_ALREADY_USED", message: "A used comp-off date is also scheduled as a working day." });
  }
  for (const rosterContext of adjacentRosters) for (const entry of rosterContext.entries) {
    const employeeId = entry.assignment.employeeId;
    employeeDays.set(employeeId, (employeeDays.get(employeeId) ?? new Set()).add(dayKey(entry.date)));
  }
  for (const [key, entries] of byEmployeeDate) if (entries.length > 1) for (const e of entries) add({ employeeId: e.assignment.employeeId, assignmentId: e.assignmentId, date: e.date, code: "DUPLICATE_EMPLOYEE_ASSIGNMENT", message: "Employee has multiple assignments on the same date." });

  for (const calendar of calendars) {
    for (let day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
      const date = new Date(day); const ex = calendar.exceptions.find((x) => dayKey(x.date) === dayKey(date));
      const rule = calendar.dayRules.find((x) => x.weekday === weekday(date));
      if (!ex && !rule) { add({ date, brandId: calendar.brandId, processId: calendar.processId, code: "MISSING_OPERATING_RULE", severity: "WARNING", message: `Missing ${weekday(date)} rule for calendar ${calendar.name}.` }); continue; }
      const operating = ex ? ex.isOperatingDay : rule!.isOperating;
      const minimum = ex?.minimumStaff ?? rule?.minimumStaff ?? 0;
      if (!operating || minimum < 1) continue;
      const scheduled = byPairDate.get(`${calendar.brandId}|${calendar.processId}|${dayKey(date)}`)?.length ?? 0;
      if (scheduled < minimum) add({ date, brandId: calendar.brandId, processId: calendar.processId, code: "MINIMUM_STAFFING_NOT_MET", message: `Scheduled ${scheduled} of ${minimum} required for Brand/Process ${calendar.brandId}/${calendar.processId}.` });
      const eligible = eligibleAssignments.some((a) => a.brandId === calendar.brandId && a.processId === calendar.processId && !leaves.some((l) => l.employeeId === a.employeeId && date >= l.startDate && date <= l.endDate) && !weeklyOffs.some((w) => w.employeeId === a.employeeId && w.weekday === weekday(date) && date >= w.effectiveFrom && (!w.effectiveTo || date <= w.effectiveTo)));
      if (!eligible) add({ date, brandId: calendar.brandId, processId: calendar.processId, code: "NO_ELIGIBLE_EMPLOYEES", message: "No eligible employees are assigned to this required Brand and Process." });
    }
  }
  for (const entry of activeEntries) {
    const employee = entry.assignment.employee;
    const days = [...(employeeDays.get(employee.id) ?? [])].sort();
    const applicableRules = rules.filter((r) => r.scope === "COMPANY" || (r.scope === "POD" && r.podId === employee.podId) || (r.scope === "BRAND" && r.brandId === entry.assignment.brandId) || (r.scope === "PROCESS" && r.processId === entry.assignment.processId));
    for (const rule of applicableRules) {
      const streak = days.filter((d) => d <= dayKey(entry.date)).reduce((n, d, i, arr) => i > 0 && (Date.parse(`${d}T00:00:00Z`) - Date.parse(`${arr[i-1]}T00:00:00Z`)) === 86400000 ? n + 1 : 1, 0);
      if (rule.maxConsecutiveWorkDays && streak > rule.maxConsecutiveWorkDays) add({ employeeId: employee.id, assignmentId: entry.assignmentId, date: entry.date, code: "MAX_CONSECUTIVE_DAYS_EXCEEDED", message: `Maximum consecutive work days (${rule.maxConsecutiveWorkDays}) exceeded.` });
      const weekStart = new Date(entry.date); weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
      const weekEnd = new Date(weekStart); weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
      const count = days.filter((d) => d >= dayKey(weekStart) && d <= dayKey(weekEnd)).length;
      const fullWeekKnown = Array.from({ length: 7 }, (_, i) => { const d = new Date(weekStart); d.setUTCDate(d.getUTCDate() + i); return d; }).every((d) => (d >= start && d <= end) || contextCoveredMonths.has(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`));
      if (rule.maxAssignmentsPerDay && (byEmployeeDate.get(`${employee.id}|${dayKey(entry.date)}`)?.length ?? 0) > rule.maxAssignmentsPerDay) add({ employeeId: employee.id, assignmentId: entry.assignmentId, date: entry.date, code: "MAX_DAILY_ASSIGNMENTS_EXCEEDED", message: "Maximum daily assignments exceeded." });
      if (fullWeekKnown && rule.maxAssignmentsPerWeek && count > rule.maxAssignmentsPerWeek) add({ employeeId: employee.id, assignmentId: entry.assignmentId, date: entry.date, code: "MAX_WEEKLY_ASSIGNMENTS_EXCEEDED", message: "Maximum weekly assignments exceeded." });
      if (fullWeekKnown && rule.minDaysOffPerWeek && count > 7 - rule.minDaysOffPerWeek) add({ employeeId: employee.id, assignmentId: entry.assignmentId, date: entry.date, code: "MINIMUM_DAYS_OFF_VIOLATED", message: "Minimum days off per week violated." });
    }
  }

  const unique = new Map<string, Finding>();
  for (const f of findings) unique.set(conflictKey(f), f);
  const seen = new Set<string>();
  const retained = new Set<string>();
  const reconcile = async (tx: Prisma.TransactionClient | typeof prisma) => {
    for (const f of unique.values()) {
      const key = conflictKey(f); seen.add(key);
      const previous = existing.find((c) => c.identityKey === key && !retained.has(c.id)) ?? existing.find((c) => !c.identityKey && !retained.has(c.id) && c.code === f.code && (c.date ? dayKey(c.date) : "") === (f.date ? dayKey(f.date) : "") && c.employeeId === (f.employeeId ?? null) && c.assignmentId === (f.assignmentId ?? null));
      if (previous) { retained.add(previous.id); await tx.rosterConflict.update({ where: { id: previous.id }, data: { identityKey: key, message: f.message, severity: f.severity ?? "ERROR", isResolved: false } }); }
      else await tx.rosterConflict.upsert({ where: { rosterId_identityKey: { rosterId, identityKey: key } }, create: { rosterId, identityKey: key, employeeId: f.employeeId, assignmentId: f.assignmentId, date: f.date, code: f.code, message: f.message, severity: f.severity ?? "ERROR" }, update: { message: f.message, severity: f.severity ?? "ERROR", isResolved: false } });
    }
    for (const c of existing) if (!retained.has(c.id) && !seen.has(c.identityKey ?? conflictKey({ code: c.code, date: c.date ?? undefined, employeeId: c.employeeId ?? undefined, assignmentId: c.assignmentId ?? undefined })) && !c.isResolved) await tx.rosterConflict.update({ where: { id: c.id }, data: { isResolved: true } });
  };
  if (options.persist === false) return [...unique.values()].map((f) => ({ ...f, isResolved: false }));
  if (options.client) await reconcile(options.client);
  else await prisma.$transaction(reconcile, { isolationLevel: "Serializable" });
  return db.rosterConflict.findMany({ where: { rosterId }, orderBy: [{ severity: "desc" }, { date: "asc" }] });
}
