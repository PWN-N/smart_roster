
import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";

import {
  createCompOffSchema,
  updateCompOffStatusSchema,
} from "../validators/compOff.validator.js";

// CREATE COMP-OFF
export const createCompOff = async (
  req: Request,
  res: Response
) => {
  const validation = createCompOffSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid comp-off data",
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

    const compOff = await prisma.compOff.create({
      data: {
        employeeId: data.employeeId,
        earnedDate: new Date(`${data.earnedDate}T00:00:00.000Z`),
        expiryDate: data.expiryDate
          ? new Date(`${data.expiryDate}T00:00:00.000Z`)
          : null,
        reason: data.reason,
        status: "AVAILABLE",
      },
      include: {
        employee: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Comp-off created successfully",
      data: compOff,
    });
  } catch (error) {
    console.error("Create Comp-Off Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create comp-off",
    });
  }
};

// GET ALL COMP-OFFS
export const getCompOffs = async (
  req: Request,
  res: Response
) => {
  try {
    const { employeeId, status } = req.query;

    const compOffs = await prisma.compOff.findMany({
      where: {
        ...(typeof employeeId === "string" ? { employeeId } : {}),
        ...(typeof status === "string" &&
        ["AVAILABLE", "USED", "EXPIRED"].includes(status)
          ? { status: status as "AVAILABLE" | "USED" | "EXPIRED" }
          : {}),
      },
      include: {
        employee: true,
      },
      orderBy: {
        earnedDate: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: compOffs.length,
      data: compOffs,
    });
  } catch (error) {
    console.error("Get Comp-Offs Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch comp-offs",
    });
  }
};

// GET COMP-OFF BY ID
export const getCompOffById = async (
  req: Request,
  res: Response
) => {
  try {
    const compOff = await prisma.compOff.findUnique({
      where: { id: String(req.params.id) },
      include: { employee: true },
    });

    if (!compOff) {
      return res.status(404).json({
        success: false,
        message: "Comp-off not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: compOff,
    });
  } catch (error) {
    console.error("Get Comp-Off Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch comp-off",
    });
  }
};

// MARK COMP-OFF AS USED OR EXPIRED
export const updateCompOffStatus = async (
  req: Request,
  res: Response
) => {
  const validation = updateCompOffStatusSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid comp-off status",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const data = validation.data;

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.compOff.findUnique({
        where: { id: String(req.params.id) },
      });

      if (!existing) {
        throw new Error("COMP_OFF_NOT_FOUND");
      }

      if (existing.status !== "AVAILABLE") {
        throw new Error("COMP_OFF_NOT_AVAILABLE");
      }

      const expiryDate = existing.expiryDate;

      if (
        data.status === "USED" &&
        expiryDate &&
        new Date(`${data.usedDate}T00:00:00.000Z`) > expiryDate
      ) {
        throw new Error("COMP_OFF_EXPIRED");
      }

      if (
        data.status === "EXPIRED" &&
        (!expiryDate || expiryDate > new Date())
      ) {
        throw new Error("COMP_OFF_NOT_EXPIRED");
      }

      return tx.compOff.update({
        where: { id: String(req.params.id) },
        data: {
          status: data.status,
          usedDate:
            data.status === "USED" && data.usedDate
              ? new Date(`${data.usedDate}T00:00:00.000Z`)
              : null,
        },
        include: {
          employee: true,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: `Comp-off marked as ${data.status.toLowerCase()}`,
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      const errors: Record<string, { status: number; message: string }> = {
        COMP_OFF_NOT_FOUND: {
          status: 404,
          message: "Comp-off not found",
        },
        COMP_OFF_NOT_AVAILABLE: {
          status: 409,
          message: "Only available comp-offs can be updated",
        },
        COMP_OFF_EXPIRED: {
          status: 409,
          message: "This comp-off has expired and cannot be used",
        },
        COMP_OFF_NOT_EXPIRED: {
          status: 409,
          message: "Comp-off cannot be marked expired before its expiry date",
        },
      };

      const knownError = errors[error.message];

      if (knownError) {
        return res.status(knownError.status).json({
          success: false,
          message: knownError.message,
        });
      }
    }

    console.error("Update Comp-Off Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update comp-off status",
    });
  }
};
