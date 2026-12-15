
import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import {
  createLeaveSchema,
  updateLeaveStatusSchema,
} from "../validators/leave.validator.js";

// CREATE LEAVE REQUEST
export const createLeave = async (req: Request, res: Response) => {
  const validation = createLeaveSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid leave data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const data = validation.data;

  try {
    const employee = await prisma.employee.findFirst({
      where: {
        id: data.employeeId,
        status: "ACTIVE",
      },
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found or inactive",
      });
    }

    const leave = await prisma.leave.create({
      data: {
        employeeId: data.employeeId,
        leaveType: data.leaveType,
        startDate: new Date(`${data.startDate}T00:00:00.000Z`),
        endDate: new Date(`${data.endDate}T00:00:00.000Z`),
        reason: data.reason,
        status: "PENDING",
      },
      include: {
        employee: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Leave request created successfully",
      data: leave,
    });
  } catch (error) {
    console.error("Create Leave Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create leave request",
    });
  }
};

// GET ALL LEAVE REQUESTS
export const getLeaves = async (req: Request, res: Response) => {
  try {
    const { employeeId, status } = req.query;

    const leaves = await prisma.leave.findMany({
      where: {
        ...(typeof employeeId === "string" ? { employeeId } : {}),
        ...(typeof status === "string" &&
        ["PENDING", "APPROVED", "REJECTED", "CANCELLED"].includes(status)
          ? { status: status as "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" }
          : {}),
      },
      include: {
        employee: true,
      },
      orderBy: {
        startDate: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: leaves.length,
      data: leaves,
    });
  } catch (error) {
    console.error("Get Leaves Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch leave requests",
    });
  }
};

// GET LEAVE BY ID
export const getLeaveById = async (req: Request, res: Response) => {
  try {
    const leave = await prisma.leave.findUnique({
      where: { id: String(req.params.id) },
      include: { employee: true },
    });

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: leave,
    });
  } catch (error) {
    console.error("Get Leave Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch leave request",
    });
  }
};

// APPROVE, REJECT OR CANCEL LEAVE
export const updateLeaveStatus = async (
  req: Request,
  res: Response
) => {
  const validation = updateLeaveStatusSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid leave status",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const existing = await prisma.leave.findUnique({
      where: { id: String(req.params.id) },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    if (existing.status !== "PENDING") {
      return res.status(409).json({
        success: false,
        message: "Only pending leave requests can be updated",
      });
    }

    const leave = await prisma.leave.update({
      where: { id: String(req.params.id) },
      data: { status: validation.data.status },
      include: { employee: true },
    });

    return res.status(200).json({
      success: true,
      message: `Leave request ${validation.data.status.toLowerCase()} successfully`,
      data: leave,
    });
  } catch (error) {
    console.error("Update Leave Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update leave status",
    });
  }
};
