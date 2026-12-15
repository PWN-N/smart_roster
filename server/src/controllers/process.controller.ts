
import { Request, Response } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import {
  createProcessSchema,
  updateProcessSchema,
} from "../validators/process.validator.js";

// CREATE PROCESS
export const createProcess = async (req: Request, res: Response) => {
  const validation = createProcessSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.flatten(),
    });
  }

  try {
    const process = await prisma.process.create({
      data: validation.data,
    });

    return res.status(201).json({
      success: true,
      message: "Process created successfully",
      data: process,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Process code already exists",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to create process",
    });
  }
};

// GET ALL PROCESSES
export const getProcesses = async (_req: Request, res: Response) => {
  try {
    const processes = await prisma.process.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            assignments: true,
            operatingCalendars: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      count: processes.length,
      data: processes,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch processes",
    });
  }
};

// GET PROCESS BY ID
export const getProcessById = async (req: Request, res: Response) => {
  try {
    const process = await prisma.process.findUnique({
      where: { id: req.params.id as string },
      include: {
        assignments: {
          include: {
            employee: true,
            brand: true,
          },
        },
        operatingCalendars: true,
      },
    });

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: process,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch process",
    });
  }
};

// UPDATE PROCESS
export const updateProcess = async (req: Request, res: Response) => {
  const validation = updateProcessSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.flatten(),
    });
  }

  try {
    const process = await prisma.process.update({
      where: { id: req.params.id as string },
      data: validation.data,
    });

    return res.status(200).json({
      success: true,
      message: "Process updated successfully",
      data: process,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Process not found",
      });
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Process code already exists",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to update process",
    });
  }
};

// SOFT DELETE PROCESS
export const deleteProcess = async (req: Request, res: Response) => {
  try {
    const process = await prisma.process.update({
      where: { id: req.params.id as string },
      data: { isActive: false },
    });

    return res.status(200).json({
      success: true,
      message: "Process deactivated successfully",
      data: process,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Process not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to deactivate process",
    });
  }
};
