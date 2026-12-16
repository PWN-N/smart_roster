import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";

const router = Router();
router.get("/", async (_req, res) => res.json({ success: true, data: await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, isActive: true, employeeId: true, createdAt: true }, orderBy: { createdAt: "desc" } }) }));
router.patch("/:id/employee", async (req, res) => {
  const parsed = z.object({ employeeId: z.string().min(1).nullable() }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Provide an employee ID or null to unlink the account" });
  if (parsed.data.employeeId) {
    const employee = await prisma.employee.findUnique({ where: { id: parsed.data.employeeId }, select: { id: true } });
    if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });
  }
  try {
    const user = await prisma.user.update({ where: { id: req.params.id! }, data: { employeeId: parsed.data.employeeId }, select: { id: true, name: true, email: true, employeeId: true } });
    return res.json({ success: true, data: user });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return res.status(409).json({ success: false, message: "That employee is already linked to another account" });
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") return res.status(404).json({ success: false, message: "User not found" });
    return res.status(500).json({ success: false, message: "Unable to link employee" });
  }
});
export default router;
