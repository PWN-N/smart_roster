
import { Request, Response } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";

import {
  createAssignmentSchema,
  updateAssignmentSchema,
} from "../validators/assignment.validator.js";

// CREATE ASSIGNMENT
export const createAssignment = async (req: Request, res: Response) => {
  const validation = createAssignmentSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.flatten(),
    });
  }

  const { employeeId, brandId, processId, isPrimary, priority } =
    validation.data;

  try {
    const [employee, brand, process] = await Promise.all([
      prisma.employee.findUnique({ where: { id: employeeId } }),
      prisma.brand.findUnique({ where: { id: brandId } }),
      prisma.process.findUnique({ where: { id: processId } }),
    ]);

    if (!employee || employee.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Employee does not exist or is inactive",
      });
    }

    if (!brand || !brand.isActive) {
      return res.status(400).json({
        success: false,
        message: "Brand does not exist or is inactive",
      });
    }

    if (!process || !process.isActive) {
      return res.status(400).json({
        success: false,
        message: "Process does not exist or is inactive",
      });
    }

    const assignment = await prisma.employeeAssignment.create({
      data: {
        employeeId,
        brandId,
        processId,
        isPrimary,
        priority,
      },
      include: {
        employee: true,
        brand: true,
        process: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Employee assignment created successfully",
      data: assignment,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "This employee is already assigned to this brand and process",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to create assignment",
    });
  }
};

// GET ALL ASSIGNMENTS
export const getAssignments = async (_req: Request, res: Response) => {
  try {
    const assignments = await prisma.employeeAssignment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        employee: true,
        brand: true,
        process: true,
      },
    });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignments",
    });
  }
};

// GET ASSIGNMENT BY ID
export const getAssignmentById = async (req: Request, res: Response) => {
  try {
    const assignment = await prisma.employeeAssignment.findUnique({
      where: { id: req.params.id as string },
      include: {
        employee: true,
        brand: true,
        process: true,
        rosterEntries: true,
      },
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: assignment,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignment",
    });
  }
};

// UPDATE ASSIGNMENT
export const updateAssignment = async (req: Request, res: Response) => {
  const validation = updateAssignmentSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.flatten(),
    });
  }

  try {
    const assignment = await prisma.employeeAssignment.update({
      where: { id: req.params.id as string },
      data: validation.data,
      include: {
        employee: true,
        brand: true,
        process: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Assignment updated successfully",
      data: assignment,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to update assignment",
    });
  }
};

// DEACTIVATE ASSIGNMENT
export const deleteAssignment = async (req: Request, res: Response) => {
  try {
    const assignment = await prisma.employeeAssignment.update({
      where: { id: req.params.id as string },
      data: { isActive: false },
    });

    return res.status(200).json({
      success: true,
      message: "Assignment deactivated successfully",
      data: assignment,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to deactivate assignment",
    });
  }
};
