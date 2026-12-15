import { prisma } from "../config/prisma.js";

const weekday = (date: Date) => date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }).toUpperCase();
const dayKey = (date: Date) => date.toISOString().slice(0, 10);
const conflictKey = (c: { code: string; date: Date | null; employeeId: string | null; assignmentId: string | null }) =>
  [c.code, c.date ? dayKey(c.date) : "", c.employeeId ?? "", c.assignmentId ?? ""].join("|");

/** Reconciles current findings with stored conflicts, resolving stale records instead of deleting history. */
export async function detectRosterConflicts(rosterId: string) {
  const roster = await prisma.roster.findUnique({
    where: { id: rosterId },
    include: { entries: { include: { assignment: { include: { employee: true, brand: true, process: true } } }, orderBy: { date: "asc" } } },
  });
  if (!roster) return null;

  const start = new Date(Date.UTC(roster.year, roster.month - 1, 1));
  const end = new Date(Date.UTC(roster.year, roster.month, 0));
  const [leaves, weeklyOffs, calendars, rules, compOffs, existing, eligibleAssignments] = await Promise.all([
    prisma.leave.findMany({ where: { status: "APPROVED", startDate: { lte: end }, endDate: { gte: start } } }),
    prisma.weeklyOff.findMany({ where: { effectiveFrom: { lte: end }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: start } }] } }),
    prisma.operatingCalendar.findMany({ where: { isActive: true }, include: { dayRules: true, exceptions: true } }),
    prisma.schedulingRule.findMany({ where: { isActive: true, OR: [{ effectiveFrom: null }, { effectiveFrom: { lte: end } }], AND: [{ OR: [{ effectiveTo: null }, { effectiveTo: { gte: start } }] }] } }),
    prisma.compOff.findMany({ where: { OR: [{ usedDate: { gte: start, lte: end } }, { expiryDate: { gte: start, lte: end } }] } }),
    prisma.rosterConflict.findMany({ where: { rosterId } }),
    prisma.employeeAssignment.findMany({ where: { isActive: true, employee: { status: "ACTIVE" }, brand: { isActive: true }, process: { isActive: true } }, select: { employeeId: true, brandId: true, processId: true } }),
  ]);
  type Finding = { employeeId?: string; assignmentId?: string; date?: Date; code: string; severity?: "INFO" | "WARNING" | "ERROR"; message: string };
  const findings: Finding[] = [];
  const add = (f: Finding) => findings.push(f);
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
  for (const [key, entries] of byEmployeeDate) if (entries.length > 1) for (const e of entries) add({ employeeId: e.assignment.employeeId, assignmentId: e.assignmentId, date: e.date, code: "DUPLICATE_EMPLOYEE_ASSIGNMENT", message: "Employee has multiple assignments on the same date." });

  for (const calendar of calendars) {
    for (let day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
      const date = new Date(day); const ex = calendar.exceptions.find((x) => dayKey(x.date) === dayKey(date));
      const rule = calendar.dayRules.find((x) => x.weekday === weekday(date));
      if (!ex && !rule) { add({ date, code: "MISSING_OPERATING_RULE", severity: "WARNING", message: `Missing ${weekday(date)} rule for calendar ${calendar.name}.` }); continue; }
      const operating = ex ? ex.isOperatingDay : rule!.isOperating;
      const minimum = ex?.minimumStaff ?? rule?.minimumStaff ?? 0;
      if (!operating || minimum < 1) continue;
      const scheduled = byPairDate.get(`${calendar.brandId}|${calendar.processId}|${dayKey(date)}`)?.length ?? 0;
      if (scheduled < minimum) add({ date, code: "MINIMUM_STAFFING_NOT_MET", message: `Scheduled ${scheduled} of ${minimum} required for Brand/Process ${calendar.brandId}/${calendar.processId}.` });
      const eligible = eligibleAssignments.some((a) => a.brandId === calendar.brandId && a.processId === calendar.processId && !leaves.some((l) => l.employeeId === a.employeeId && date >= l.startDate && date <= l.endDate) && !weeklyOffs.some((w) => w.employeeId === a.employeeId && w.weekday === weekday(date) && date >= w.effectiveFrom && (!w.effectiveTo || date <= w.effectiveTo)));
      if (!eligible) add({ date, code: "NO_ELIGIBLE_EMPLOYEES", message: "No eligible employees are assigned to this required Brand and Process." });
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
      if (rule.maxAssignmentsPerDay && (byEmployeeDate.get(`${employee.id}|${dayKey(entry.date)}`)?.length ?? 0) > rule.maxAssignmentsPerDay) add({ employeeId: employee.id, assignmentId: entry.assignmentId, date: entry.date, code: "MAX_DAILY_ASSIGNMENTS_EXCEEDED", message: "Maximum daily assignments exceeded." });
      if (rule.maxAssignmentsPerWeek && count > rule.maxAssignmentsPerWeek) add({ employeeId: employee.id, assignmentId: entry.assignmentId, date: entry.date, code: "MAX_WEEKLY_ASSIGNMENTS_EXCEEDED", message: "Maximum weekly assignments exceeded." });
      if (rule.minDaysOffPerWeek && count > 7 - rule.minDaysOffPerWeek) add({ employeeId: employee.id, assignmentId: entry.assignmentId, date: entry.date, code: "MINIMUM_DAYS_OFF_VIOLATED", message: "Minimum days off per week violated." });
    }
  }

  const unique = new Map<string, Finding>();
  for (const f of findings) unique.set(conflictKey({ ...f, employeeId: f.employeeId ?? null, assignmentId: f.assignmentId ?? null, date: f.date ?? null }), f);
  const seen = new Set<string>();
  for (const f of unique.values()) {
    const key = conflictKey({ ...f, employeeId: f.employeeId ?? null, assignmentId: f.assignmentId ?? null, date: f.date ?? null }); seen.add(key);
    const previous = existing.find((c) => conflictKey(c) === key);
    if (previous) await prisma.rosterConflict.update({ where: { id: previous.id }, data: { message: f.message, severity: f.severity ?? "ERROR", isResolved: false } });
    else await prisma.rosterConflict.create({ data: { rosterId, employeeId: f.employeeId, assignmentId: f.assignmentId, date: f.date, code: f.code, message: f.message, severity: f.severity ?? "ERROR" } });
  }
  for (const c of existing) if (!seen.has(conflictKey(c)) && !c.isResolved) await prisma.rosterConflict.update({ where: { id: c.id }, data: { isResolved: true } });
  return prisma.rosterConflict.findMany({ where: { rosterId }, orderBy: [{ severity: "desc" }, { date: "asc" }] });
}
