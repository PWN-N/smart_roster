import { Request, Response } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import {
  createPodSchema,
  updatePodSchema,
  updatePodMembersSchema,
} from "../validators/pod.validator.js";

export const createPod = async (req: Request, res: Response) => {
  const validation = createPodSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid pod data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { name, description, leadEmployeeId } = validation.data;

  try {
    const pod = await prisma.$transaction(async (tx) => {
      // 1. Verify that the Pod Lead exists and is active.
      if (leadEmployeeId) {
        const lead = await tx.employee.findFirst({
          where: {
            id: leadEmployeeId,
            status: "ACTIVE",
          },
        });

        if (!lead) {
          throw new Error("INVALID_POD_LEAD");
        }
      }

      // 2. Create the Pod.
      const newPod = await tx.pod.create({
        data: {
          name,
          description,
          leadEmployeeId,
        },
      });

      // 3. Automatically assign the Pod Lead as a member.
      if (leadEmployeeId) {
        await tx.employee.update({
          where: {
            id: leadEmployeeId,
          },
          data: {
            podId: newPod.id,
          },
        });
      }

      // 4. Return the Pod with its lead and members.
      return tx.pod.findUnique({
        where: {
          id: newPod.id,
        },
        include: {
          lead: true,
          members: true,
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Pod created successfully",
      data: pod,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_POD_LEAD") {
      return res.status(400).json({
        success: false,
        message: "Pod Lead does not exist or is inactive",
      });
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "A Pod with this name already exists",
      });
    }

    console.error("Create Pod Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create pod",
    });
  }
};

export const getPods = async (_req: Request, res: Response) => {
  try {
    const pods = await prisma.pod.findMany({
      orderBy: { createdAt: "desc" },
      include: { lead: true, _count: { select: { members: true } } },
    });
    return res.status(200).json({ success: true, count: pods.length, data: pods });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to fetch pods" });
  }
};

export const getPodById = async (req: Request, res: Response) => {
  try {
    const podId = req.params.id;
    if (typeof podId !== "string") {
      return res.status(400).json({ success: false, message: "Invalid pod ID" });
    }
    const pod = await prisma.pod.findUnique({
      where: { id: podId },
      include: {
        lead: true,
        members: { include: { assignments: { include: { brand: true, process: true } } } },
      },
    });
    if (!pod) return res.status(404).json({ success: false, message: "Pod not found" });
    return res.status(200).json({ success: true, data: pod });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to fetch pod" });
  }
};

export const updatePod = async (req: Request, res: Response) => {
  const validation = updatePodSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ success: false, errors: validation.error.flatten() });
  }
  const { leadEmployeeId, ...podData } = validation.data;
  try {
    if (leadEmployeeId) {
      const lead = await prisma.employee.findFirst({
        where: { id: leadEmployeeId, status: "ACTIVE" },
      });
      if (!lead) {
        return res.status(400).json({ success: false, message: "Pod lead must be an existing active employee" });
      }
    }
    const pod = await prisma.$transaction(async (tx) => {
      const current = await tx.pod.findUnique({ where: { id: String(req.params.id) } });
      if (!current) throw new Error("POD_NOT_FOUND");
      const updated = await tx.pod.update({
        where: { id: current.id },
        data: { ...podData, ...(leadEmployeeId !== undefined ? { leadEmployeeId } : {}) },
      });
      if (leadEmployeeId) {
        await tx.employee.update({ where: { id: leadEmployeeId }, data: { podId: updated.id } });
      }
      return tx.pod.findUnique({ where: { id: updated.id }, include: { lead: true, members: true } });
    });
    return res.status(200).json({ success: true, message: "Pod updated successfully", data: pod });
  } catch (error) {
    if (error instanceof Error && error.message === "POD_NOT_FOUND") {
      return res.status(404).json({ success: false, message: "Pod not found" });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ success: false, message: "A pod with this name already exists" });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to update pod" });
  }
};

export const updatePodMembers = async (req: Request, res: Response) => {
  const validation = updatePodMembersSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ success: false, errors: validation.error.flatten() });
  }
  const employeeIds = [...new Set(validation.data.employeeIds)];
  try {
    const podId = req.params.id;
    if (typeof podId !== "string") {
      return res.status(400).json({ success: false, message: "Invalid pod ID" });
    }
    const pod = await prisma.pod.findUnique({ where: { id: podId } });
    if (!pod) return res.status(404).json({ success: false, message: "Pod not found" });
    const employees = await prisma.employee.findMany({
      where: { id: { in: employeeIds }, status: "ACTIVE" }, select: { id: true },
    });
    if (employees.length !== employeeIds.length) {
      return res.status(400).json({ success: false, message: "One or more employee IDs are invalid or inactive" });
    }
    await prisma.$transaction(employeeIds.map((employeeId) => prisma.employee.update({
      where: { id: employeeId }, data: { podId: pod.id },
    })));
    const updatedPod = await prisma.pod.findUnique({ where: { id: pod.id }, include: { lead: true, members: true } });
    return res.status(200).json({ success: true, message: "Pod members assigned successfully", data: updatedPod });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to assign pod members" });
  }
};

export const deletePod = async (req: Request, res: Response) => {
  try {
    await prisma.pod.delete({ where: { id: String(req.params.id) } });
    return res.status(200).json({ success: true, message: "Pod deleted successfully. Its members are now unassigned." });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Pod not found" });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to delete pod" });
  }
};
