
import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";

const createWeeklyOffSchema = z.object({
  employeeId: z.string().min(1),
  weekday: z.union([z.string(), z.number().int()]),
  effectiveFrom: z.string().min(1),
  effectiveTo: z.string().optional().nullable(),
});

const updateWeeklyOffSchema = z.object({
  weekday: z.union([z.string(), z.number().int()]).optional(),
  effectiveFrom: z.string().min(1).optional(),
  effectiveTo: z.string().optional().nullable(),
});

// CREATE WEEKLY OFF
export const createWeeklyOff = async (
  req: Request,
  res: Response
) => {
  const validation = createWeeklyOffSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid weekly off data",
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

    const weeklyOff = await prisma.weeklyOff.create({
      data: {
        employeeId: data.employeeId,
        weekday: data.weekday,
        effectiveFrom: new Date(`${data.effectiveFrom}T00:00:00.000Z`),
        effectiveTo: data.effectiveTo
          ? new Date(`${data.effectiveTo}T00:00:00.000Z`)
          : null,
      },
      include: {
        employee: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Weekly off created successfully",
      data: weeklyOff,
    });
  } catch (error) {
    console.error("Create Weekly Off Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create weekly off",
    });
  }
};

// GET ALL WEEKLY OFFS
export const getWeeklyOffs = async (
  req: Request,
  res: Response
) => {
  try {
    const { employeeId } = req.query;

    const weeklyOffs = await prisma.weeklyOff.findMany({
      where: {
        ...(typeof employeeId === "string" ? { employeeId } : {}),
      },
      include: {
        employee: true,
      },
      orderBy: [
        { employeeId: "asc" },
        { effectiveFrom: "desc" },
      ],
    });

    return res.status(200).json({
      success: true,
      count: weeklyOffs.length,
      data: weeklyOffs,
    });
  } catch (error) {
    console.error("Get Weekly Offs Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch weekly offs",
    });
  }
};

// UPDATE WEEKLY OFF
export const updateWeeklyOff = async (
  req: Request,
  res: Response
) => {
  const validation = updateWeeklyOffSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid weekly off data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const existing = await prisma.weeklyOff.findUnique({
      where: { id: String(req.params.id) },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Weekly off not found",
      });
    }

    const data = validation.data;

    const effectiveFrom = data.effectiveFrom
      ? new Date(`${data.effectiveFrom}T00:00:00.000Z`)
      : existing.effectiveFrom;

    const effectiveTo =
      data.effectiveTo === undefined
        ? existing.effectiveTo
        : data.effectiveTo
          ? new Date(`${data.effectiveTo}T00:00:00.000Z`)
          : null;

    if (effectiveTo && effectiveTo < effectiveFrom) {
      return res.status(400).json({
        success: false,
        message: "Effective end date cannot be before start date",
      });
    }

    const weeklyOff = await prisma.weeklyOff.update({
      where: { id: String(req.params.id) },
      data: {
        ...(data.weekday !== undefined
          ? { weekday: data.weekday }
          : {}),
        effectiveFrom,
        effectiveTo,
      },
      include: { employee: true },
    });

    return res.status(200).json({
      success: true,
      message: "Weekly off updated successfully",
      data: weeklyOff,
    });
  } catch (error) {
    console.error("Update Weekly Off Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update weekly off",
    });
  }
};

// DELETE WEEKLY OFF
export const deleteWeeklyOff = async (
  req: Request,
  res: Response
) => {
  try {
    await prisma.weeklyOff.delete({
      where: { id: String(req.params.id) },
    });

    return res.status(200).json({
      success: true,
      message: "Weekly off deleted successfully",
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Weekly off not found",
      });
    }

    console.error("Delete Weekly Off Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete weekly off",
    });
  }
};
