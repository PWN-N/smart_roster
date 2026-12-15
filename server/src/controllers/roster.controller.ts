import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { detectRosterConflicts } from "../services/rosterConflict.service.js";
import { generateMonthlyRoster } from "../services/rosterGenerator.service.js";

const id = (v: string | string[] | undefined) => Array.isArray(v) ? v[0] ?? "" : v ?? "";
const dateParam = z.iso.date();
const entryInclude = { assignment: { include: { employee: { include: { pod: true } }, brand: true, process: true } } };
const rosterInclude = { entries: { include: entryInclude, orderBy: { date: "asc" as const } }, conflicts: { orderBy: { date: "asc" as const } } };
function groupByDate<T extends { date: Date }>(rows: T[]) {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    const key = row.date.toISOString().slice(0, 10);
    grouped.set(key, [...(grouped.get(key) ?? []), row]);
  }
  return [...grouped.entries()];
}
const sendError = (res: Response, error: unknown, message: string) => { console.error(message, error); return res.status(500).json({ success: false, message }); };

async function withVersionRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try { return await operation(); }
    catch (error) {
      const code = (error as { code?: string }).code;
      if (attempt >= 2 || (code !== "P2002" && code !== "P2034")) throw error;
    }
  }
}

export async function generateRoster(req: Request, res: Response) {
  const parsed = z.object({ year: z.number().int().min(2020).max(2100), month: z.number().int().min(1).max(12) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid roster generation request", errors: parsed.error.flatten().fieldErrors });
  try {
    const { year, month } = parsed.data;
    const solverResult = await generateMonthlyRoster({ year, month });
    if (!["OPTIMAL", "FEASIBLE"].includes(solverResult.status)) return res.status(solverResult.status === "INFEASIBLE" || solverResult.status === "INVALID_CONFIGURATION" ? 422 : 500).json({ success: false, message: "A valid roster could not be generated", status: solverResult.status, conflicts: solverResult.conflicts, limitations: solverResult.limitations });
    const createdResult = await withVersionRetry(() => prisma.$transaction(async (tx) => {
      const latest = await tx.roster.findFirst({ where: { year, month }, orderBy: { version: "desc" }, select: { version: true } });
      const created = await tx.roster.create({ data: { year, month, version: (latest?.version ?? 0) + 1, status: "GENERATED", generatedAt: new Date() } });
      if (solverResult.entries.length) await tx.rosterEntry.createMany({ data: solverResult.entries.map((e: { assignmentId: string; date: string }) => ({ rosterId: created.id, assignmentId: e.assignmentId, date: new Date(`${e.date}T00:00:00.000Z`), status: "SCHEDULED", source: "GENERATED" })) });
      const conflicts = await detectRosterConflicts(created.id, { client: tx });
      if (!conflicts) throw new Error("CONFLICT_DETECTION_FAILED");
      return { roster: await tx.roster.findUnique({ where: { id: created.id }, include: rosterInclude }), conflicts };
    }, { isolationLevel: "Serializable" }));
    return res.status(201).json({ success: true, message: "Monthly roster generated successfully", solverStatus: solverResult.status, objectiveValue: solverResult.objectiveValue, limitations: solverResult.limitations, data: { ...createdResult.roster, conflicts: createdResult.conflicts } });
  } catch (error) { return sendError(res, error, "Failed to generate monthly roster"); }
}

export async function listRosters(req: Request, res: Response) {
  const q = z.object({ year: z.coerce.number().int().optional(), month: z.coerce.number().int().min(1).max(12).optional(), status: z.enum(["DRAFT", "GENERATED", "PUBLISHED", "ARCHIVED"]).optional(), page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20) }).safeParse(req.query);
  if (!q.success) return res.status(400).json({ success: false, message: "Invalid roster filters", errors: q.error.flatten().fieldErrors });
  try { const { page, pageSize, ...filter } = q.data; const where = { ...filter }; const [total, rows] = await Promise.all([prisma.roster.count({ where }), prisma.roster.findMany({ where, orderBy: [{ year: "desc" }, { month: "desc" }, { version: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { _count: { select: { entries: true, conflicts: true } } } })]); return res.json({ success: true, message: "Rosters retrieved successfully", count: total, page, pageSize, data: rows.map(({ _count, ...r }) => ({ ...r, entryCount: _count.entries, conflictCount: _count.conflicts })) }); } catch (e) { return sendError(res, e, "Failed to fetch rosters"); }
}

export async function getRoster(req: Request, res: Response) { try { const roster = await prisma.roster.findUnique({ where: { id: id(req.params.id) }, include: rosterInclude }); if (!roster) return res.status(404).json({ success: false, message: "Roster not found" }); const from = typeof req.query.from === "string" ? dateParam.safeParse(req.query.from) : null; const to = typeof req.query.to === "string" ? dateParam.safeParse(req.query.to) : null; if ((from && !from.success) || (to && !to.success)) return res.status(400).json({ success: false, message: "Invalid date filter" }); const entries = roster.entries.filter((e) => (!from?.success || e.date >= new Date(`${from.data}T00:00:00Z`)) && (!to?.success || e.date <= new Date(`${to.data}T00:00:00Z`))); return res.json({ success: true, message: "Roster retrieved successfully", data: { ...roster, entries } }); } catch (e) { return sendError(res, e, "Failed to fetch roster"); } }

export async function getRosterCalendar(req: Request, res: Response) { const r = await prisma.roster.findUnique({ where: { id: id(req.params.id) }, include: { entries: { where: { status: "SCHEDULED" }, include: entryInclude, orderBy: { date: "asc" } } } }).catch(() => null); if (!r) return res.status(404).json({ success: false, message: "Roster not found" }); return res.json({ success: true, message: "Roster calendar retrieved successfully", data: groupByDate(r.entries).map(([date, entries]) => ({ date, entries: entries.map((e) => ({ employee: e.assignment.employee, brand: e.assignment.brand, process: e.assignment.process, assignmentId: e.assignmentId, status: e.status, source: e.source })) })) }); }

export async function getEmployeeRoster(req: Request, res: Response) { try { const rosterId = id(req.params.id), employeeId = id(req.params.employeeId); const roster = await prisma.roster.findUnique({ where: { id: rosterId } }); if (!roster) return res.status(404).json({ success: false, message: "Roster not found" }); const [employee, entries, offs, leaves] = await Promise.all([prisma.employee.findUnique({ where: { id: employeeId }, include: { pod: true } }), prisma.rosterEntry.findMany({ where: { rosterId, assignment: { employeeId } }, include: entryInclude, orderBy: { date: "asc" } }), prisma.weeklyOff.findMany({ where: { employeeId, effectiveFrom: { lte: new Date(Date.UTC(roster.year, roster.month, 0)) }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date(Date.UTC(roster.year, roster.month - 1, 1)) } }] } }), prisma.leave.findMany({ where: { employeeId, status: "APPROVED", startDate: { lte: new Date(Date.UTC(roster.year, roster.month, 0)) }, endDate: { gte: new Date(Date.UTC(roster.year, roster.month - 1, 1)) } } })]); if (!employee) return res.status(404).json({ success: false, message: "Employee not found" }); const days = Array.from({ length: new Date(roster.year, roster.month, 0).getDate() }, (_, i) => { const date = new Date(Date.UTC(roster.year, roster.month - 1, i + 1)); const entry = entries.find((e) => e.date.getTime() === date.getTime()); const off = offs.some((o) => o.weekday === date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }).toUpperCase() && date >= o.effectiveFrom && (!o.effectiveTo || date <= o.effectiveTo)); const leave = leaves.some((l) => date >= l.startDate && date <= l.endDate); return { date, status: entry?.status ?? (leave ? "LEAVE" : off ? "WEEKLY_OFF" : "UNSCHEDULED"), entry: entry ?? null }; }); return res.json({ success: true, message: "Employee roster retrieved successfully", data: { roster: { id: roster.id, year: roster.year, month: roster.month }, employee, days } }); } catch (e) { return sendError(res, e, "Failed to fetch employee roster"); } }

export async function getPodRoster(req: Request, res: Response) { try { const rosterId = id(req.params.id), podId = id(req.params.podId); const pod = await prisma.pod.findUnique({ where: { id: podId }, include: { members: { include: { assignments: { where: { rosterEntries: { some: { rosterId, status: "SCHEDULED" } } }, include: { rosterEntries: { where: { rosterId, status: "SCHEDULED" }, orderBy: { date: "asc" } }, brand: true, process: true } } } } } }); if (!pod) return res.status(404).json({ success: false, message: "Pod not found" }); return res.json({ success: true, message: "Pod roster retrieved successfully", data: pod }); } catch (e) { return sendError(res, e, "Failed to fetch Pod roster"); } }

async function getDimensionRoster(req: Request, res: Response, dimension: "brand" | "process") { try { const rosterId = id(req.params.id), dimensionId = id(req.params[`${dimension}Id`]); const entity = dimension === "brand" ? await prisma.brand.findUnique({ where: { id: dimensionId } }) : await prisma.process.findUnique({ where: { id: dimensionId } }); if (!entity) return res.status(404).json({ success: false, message: `${dimension} not found` }); const entries = await prisma.rosterEntry.findMany({ where: { rosterId, status: "SCHEDULED", assignment: dimension === "brand" ? { brandId: dimensionId } : { processId: dimensionId } }, include: entryInclude, orderBy: { date: "asc" } }); return res.json({ success: true, message: `${dimension} roster retrieved successfully`, data: { [dimension]: entity, dates: groupByDate(entries).map(([date, rows]) => ({ date, entries: rows })) } }); } catch (e) { return sendError(res, e, `Failed to fetch ${dimension} roster`); } }
export const getBrandRoster = (req: Request, res: Response) => getDimensionRoster(req, res, "brand");
export const getProcessRoster = (req: Request, res: Response) => getDimensionRoster(req, res, "process");

export async function detectConflicts(req: Request, res: Response) { try { const conflicts = await detectRosterConflicts(id(req.params.id)); if (!conflicts) return res.status(404).json({ success: false, message: "Roster not found" }); return res.json({ success: true, message: "Roster conflicts detected", data: conflicts }); } catch (e) { return sendError(res, e, "Failed to detect roster conflicts"); } }
export async function listConflicts(req: Request, res: Response) { const q = z.object({ severity: z.enum(["INFO", "WARNING", "ERROR"]).optional(), isResolved: z.enum(["true", "false"]).optional(), code: z.string().optional() }).safeParse(req.query); if (!q.success) return res.status(400).json({ success: false, message: "Invalid conflict filters" }); try { const rosterId = id(req.params.id); const where = { rosterId, ...(q.data.severity ? { severity: q.data.severity } : {}), ...(q.data.isResolved ? { isResolved: q.data.isResolved === "true" } : {}), ...(q.data.code ? { code: q.data.code } : {}) }; const [data, counts] = await Promise.all([prisma.rosterConflict.findMany({ where, orderBy: [{ severity: "desc" }, { date: "asc" }] }), prisma.rosterConflict.groupBy({ by: ["severity"], where: { rosterId }, _count: true })]); return res.json({ success: true, count: data.length, counts, data }); } catch (e) { return sendError(res, e, "Failed to fetch conflicts"); } }
export async function resolveConflict(req: Request, res: Response) { try { const rosterId = id(req.params.rosterId), conflictId = id(req.params.conflictId); const conflict = await prisma.rosterConflict.findFirst({ where: { id: conflictId, rosterId } }); if (!conflict) return res.status(404).json({ success: false, message: "Conflict not found" }); const conflicts = await detectRosterConflicts(rosterId); if (conflicts?.some((c) => ("id" in c) && c.id === conflictId && !c.isResolved)) return res.status(409).json({ success: false, message: "Underlying conflict is still present" }); const data = await prisma.rosterConflict.update({ where: { id: conflictId }, data: { isResolved: true } }); return res.json({ success: true, message: "Conflict resolved", data }); } catch (e) { return sendError(res, e, "Failed to resolve conflict"); } }

export async function publishRoster(req: Request, res: Response) { try { const rosterId = id(req.params.id); const conflicts = await detectRosterConflicts(rosterId); if (!conflicts) return res.status(404).json({ success: false, message: "Roster not found" }); const errors = conflicts.filter((c) => c.severity === "ERROR" && !c.isResolved); if (errors.length) return res.status(409).json({ success: false, message: "Roster contains unresolved ERROR conflicts", conflicts: errors }); const data = await prisma.$transaction(async (tx) => { const roster = await tx.roster.findUnique({ where: { id: rosterId } }); if (!roster) throw new Error("NOT_FOUND"); if (!["DRAFT", "GENERATED"].includes(roster.status)) throw new Error("INVALID_STATE"); const published = await tx.roster.findFirst({ where: { year: roster.year, month: roster.month, status: "PUBLISHED", id: { not: rosterId } } }); if (published) throw new Error("ACTIVE_PUBLISHED_VERSION"); return tx.roster.updateMany({ where: { id: rosterId, status: { in: ["DRAFT", "GENERATED"] } }, data: { status: "PUBLISHED", publishedAt: new Date() } }); }, { isolationLevel: "Serializable" }); if (!data.count) return res.status(409).json({ success: false, message: "Roster was already published or changed" }); return res.json({ success: true, message: "Roster published successfully", data: await prisma.roster.findUnique({ where: { id: rosterId }, include: rosterInclude }) }); } catch (e) { if (e instanceof Error && e.message === "NOT_FOUND") return res.status(404).json({ success: false, message: "Roster not found" }); if (e instanceof Error && ["INVALID_STATE", "ACTIVE_PUBLISHED_VERSION"].includes(e.message)) return res.status(409).json({ success: false, message: "Roster cannot be published in its current state" }); return sendError(res, e, "Failed to publish roster"); } }
export async function archiveRoster(req: Request, res: Response) { try { const rosterId = id(req.params.id); const result = await prisma.roster.updateMany({ where: { id: rosterId, status: { in: ["DRAFT", "GENERATED", "PUBLISHED"] } }, data: { status: "ARCHIVED" } }); if (!result.count) return res.status(409).json({ success: false, message: "Roster not found or already archived" }); return res.json({ success: true, message: "Roster archived successfully", data: await prisma.roster.findUnique({ where: { id: rosterId } }) }); } catch (e) { return sendError(res, e, "Failed to archive roster"); } }

export async function editRosterEntry(req: Request, res: Response) {
  const parsed = z.object({ assignmentId: z.string().min(1).optional(), date: dateParam.optional(), notes: z.string().max(1000).nullable().optional(), status: z.enum(["SCHEDULED", "CANCELLED"]).optional() }).refine((d) => Object.keys(d).length > 0).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid roster entry update", errors: parsed.error.flatten().fieldErrors });
  try {
    const rosterId = id(req.params.rosterId), entryId = id(req.params.entryId);
    const result = await prisma.$transaction(async (tx) => {
      const roster = await tx.roster.findUnique({ where: { id: rosterId } });
      const entry = await tx.rosterEntry.findFirst({ where: { id: entryId, rosterId } });
      if (!roster || !entry) throw new Error("NOT_FOUND");
      if (!["DRAFT", "GENERATED"].includes(roster.status)) throw new Error("ROSTER_LOCKED");
      const newDate = parsed.data.date ? new Date(`${parsed.data.date}T00:00:00.000Z`) : entry.date;
      if (newDate.getUTCFullYear() !== roster.year || newDate.getUTCMonth() + 1 !== roster.month) throw new Error("OUTSIDE_MONTH");
      const assignmentId = parsed.data.assignmentId ?? entry.assignmentId;
      const assignment = await tx.employeeAssignment.findUnique({ where: { id: assignmentId }, include: { employee: true, brand: true, process: true } });
      if (!assignment || !assignment.isActive || assignment.employee.status !== "ACTIVE" || !assignment.brand.isActive || !assignment.process.isActive) throw new Error("INVALID_ASSIGNMENT");
      const beforeFindings = await detectRosterConflicts(rosterId, { client: tx, persist: false });
      const findingKey = (f: { code: string; date?: Date | null; employeeId?: string | null; assignmentId?: string | null; brandId?: string | null; processId?: string | null }) => JSON.stringify([f.code, f.date?.toISOString().slice(0, 10) ?? "", f.employeeId ?? "", f.assignmentId ?? "", f.brandId ?? "", f.processId ?? ""]);
      const previousKeys = new Set((beforeFindings ?? []).map(findingKey));
      const updated = await tx.rosterEntry.update({ where: { id: entryId }, data: { assignmentId, date: newDate, status: parsed.data.status, notes: parsed.data.notes, source: "MANUAL" }, include: entryInclude });
      const findings = await detectRosterConflicts(rosterId, { client: tx, persist: false });
      const blocking = findings?.filter((f) => f.severity === "ERROR" && f.isResolved !== true && !previousKeys.has(findingKey(f))) ?? [];
      if (blocking.length) throw new Error(`ROSTER_RULES:${[...new Set(blocking.map((f) => f.code))].join(",")}`);
      return { updated, conflicts: findings };
    }, { isolationLevel: "Serializable" });
    return res.json({ success: true, message: "Roster entry updated and validated", data: result.updated, conflicts: result.conflicts });
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    const status = code === "NOT_FOUND" ? 404 : code ? 409 : 500;
    const messages: Record<string, string> = { NOT_FOUND: "Roster or entry not found", ROSTER_LOCKED: "Published or archived roster cannot be edited", OUTSIDE_MONTH: "Entry date must remain within the roster month", INVALID_ASSIGNMENT: "Assignment must belong to an active employee and active Brand and Process" };
    if (code.startsWith("ROSTER_RULES:")) return res.status(409).json({ success: false, message: "Edit rejected because it violates roster constraints", conflicts: code.slice("ROSTER_RULES:".length).split(",") });
    if (code) return res.status(status).json({ success: false, message: messages[code] ?? "Roster entry edit conflicts with roster rules" });
    return sendError(res, e, "Failed to update roster entry");
  }
}

export async function repairRoster(req: Request, res: Response) { try { const rosterId = id(req.params.id); const roster = await prisma.roster.findUnique({ where: { id: rosterId }, include: { entries: { where: { source: "MANUAL", status: "SCHEDULED" }, include: { assignment: true } } } }); if (!roster) return res.status(404).json({ success: false, message: "Roster not found" }); if (roster.status === "PUBLISHED" || roster.status === "ARCHIVED") return res.status(409).json({ success: false, message: "Published or archived rosters cannot be repaired in place" }); const result = await generateMonthlyRoster({ year: roster.year, month: roster.month }); if (!["OPTIMAL", "FEASIBLE"].includes(result.status)) return res.status(422).json({ success: false, message: "OR-Tools could not repair this roster", solverStatus: result.status, conflicts: result.conflicts }); const generatedEntries = result.entries as { assignmentId: string; date: string }[]; const generatedAssignmentIds = [...new Set(generatedEntries.map((e) => e.assignmentId))]; const assignments = await prisma.employeeAssignment.findMany({ where: { id: { in: generatedAssignmentIds } }, select: { id: true, employeeId: true } }); const employeeByAssignment = new Map(assignments.map((a) => [a.id, a.employeeId])); const manualEmployeeDays = new Set(roster.entries.map((e) => `${e.assignment.employeeId}|${e.date.toISOString().slice(0, 10)}`)); const generated = generatedEntries.filter((e) => !manualEmployeeDays.has(`${employeeByAssignment.get(e.assignmentId)}|${e.date}`)); const created = await withVersionRetry(() => prisma.$transaction(async (tx) => { const latest = await tx.roster.findFirst({ where: { year: roster.year, month: roster.month }, orderBy: { version: "desc" }, select: { version: true } }); const next = await tx.roster.create({ data: { year: roster.year, month: roster.month, version: (latest?.version ?? 0) + 1, status: "GENERATED", generatedAt: new Date() } }); await tx.rosterEntry.createMany({ data: [...generated.map((e) => ({ rosterId: next.id, assignmentId: e.assignmentId, date: new Date(`${e.date}T00:00:00Z`), source: "GENERATED" as const })), ...roster.entries.map((e) => ({ rosterId: next.id, assignmentId: e.assignmentId, date: e.date, source: "MANUAL" as const, status: "SCHEDULED" as const, notes: e.notes }))] }); const conflicts = await detectRosterConflicts(next.id, { client: tx }); if (!conflicts) throw new Error("CONFLICT_DETECTION_FAILED"); return { roster: next, conflicts }; }, { isolationLevel: "Serializable" })); return res.json({ success: true, message: "Roster regenerated as a new version; manual entries retained and prior version preserved", data: { roster: created.roster, conflicts: created.conflicts, repairedEntries: generated.length, preservedManualEntries: roster.entries.length } }); } catch (e) { return sendError(res, e, "Failed to repair roster"); } }
