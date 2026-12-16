import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);
router.use((req, res, next) => req.user?.employeeId ? next() : res.status(403).json({ success: false, message: "Ask an administrator to link your account to an employee record" }));
const dateValue = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).transform((v) => new Date(`${v}T00:00:00.000Z`));

router.get("/schedule", async (req, res) => {
  const employeeId = req.user!.employeeId!;
  const [entries, leaves, weeklyOffs, compOffs, preferences] = await Promise.all([
    prisma.rosterEntry.findMany({ where: { assignment: { employeeId }, roster: { status: "PUBLISHED" } }, include: { roster: { select: { year: true, month: true } }, assignment: { include: { brand: true, process: true } } }, orderBy: { date: "asc" } }),
    prisma.leave.findMany({ where: { employeeId }, orderBy: { startDate: "desc" } }),
    prisma.weeklyOff.findMany({ where: { employeeId }, orderBy: { effectiveFrom: "desc" } }),
    prisma.compOff.findMany({ where: { employeeId }, orderBy: { earnedDate: "desc" } }),
    prisma.employeePreference.findMany({ where: { employeeId, isActive: true } }),
  ]);
  res.json({ success: true, data: { entries, leaves, weeklyOffs, compOffs, preferences } });
});
router.get("/leaves", async (req, res) => res.json({ success: true, data: await prisma.leave.findMany({ where: { employeeId: req.user!.employeeId! }, orderBy: { startDate: "desc" } }) }));
router.post("/leaves", async (req, res) => {
  const parsed = z.object({ leaveType: z.enum(["CASUAL", "SICK", "EARNED", "UNPAID", "OTHER"]), startDate: dateValue, endDate: dateValue, reason: z.string().trim().max(1000).optional() }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Please provide valid leave details", errors: parsed.error.flatten().fieldErrors });
  if (parsed.data.endDate < parsed.data.startDate) return res.status(400).json({ success: false, message: "End date must be on or after start date" });
  const data = await prisma.leave.create({ data: { ...parsed.data, employeeId: req.user!.employeeId! }, select: { id: true, leaveType: true, status: true, startDate: true, endDate: true, reason: true } });
  return res.status(201).json({ success: true, data });
});
router.get("/preferences", async (req, res) => res.json({ success: true, data: await prisma.employeePreference.findMany({ where: { employeeId: req.user!.employeeId! }, orderBy: { createdAt: "desc" } }) }));

export default router;
