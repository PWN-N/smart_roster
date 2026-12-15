
import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";

import {
  createEmployeePreferenceSchema,
  updateEmployeePreferenceSchema,
} from "../validators/employeePreference.validator.js";

// CREATE EMPLOYEE PREFERENCE
export const createEmployeePreference = async (
  req: Request,
  res: Response
) => {
  const validation = createEmployeePreferenceSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid employee preference",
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

    if (data.type === "PREFERRED_BRAND") {
      const brand = await prisma.brand.findFirst({
        where: { id: data.brandId!, isActive: true },
      });

      if (!brand) {
        return res.status(404).json({
          success: false,
          message: "Brand not found or inactive",
        });
      }
    }

    if (data.type === "PREFERRED_PROCESS") {
      const process = await prisma.process.findFirst({
        where: { id: data.processId!, isActive: true },
      });

      if (!process) {
        return res.status(404).json({
          success: false,
          message: "Process not found or inactive",
        });
      }
    }

    const preference = await prisma.employeePreference.create({
      data: {
        employeeId: data.employeeId,
        type: data.type,
        weekday: data.weekday ?? null,
        date: data.date
          ? new Date(`${data.date}T00:00:00.000Z`)
          : null,
        brandId: data.brandId ?? null,
        processId: data.processId ?? null,
        weight: data.weight ?? 3,
        isActive: true,
      },
      include: {
        employee: true,
        brand: true,
        process: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Employee preference created successfully",
      data: preference,
    });
  } catch (error) {
    console.error("Create Employee Preference Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create employee preference",
    });
  }
};

// GET ALL EMPLOYEE PREFERENCES
export const getEmployeePreferences = async (
  req: Request,
  res: Response
) => {
  try {
    const { employeeId, type, isActive } = req.query;

    const preferences = await prisma.employeePreference.findMany({
      where: {
        ...(typeof employeeId === "string" ? { employeeId } : {}),
        ...(typeof type === "string" &&
        [
          "PREFERRED_DAY_OFF",
          "PREFERRED_WORK_DAY",
          "PREFERRED_BRAND",
          "PREFERRED_PROCESS",
        ].includes(type)
          ? {
              type: type as
                | "PREFERRED_DAY_OFF"
                | "PREFERRED_WORK_DAY"
                | "PREFERRED_BRAND"
                | "PREFERRED_PROCESS",
            }
          : {}),
        ...(typeof isActive === "string"
          ? { isActive: isActive === "true" }
          : {}),
      },
      include: {
        employee: true,
        brand: true,
        process: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      count: preferences.length,
      data: preferences,
    });
  } catch (error) {
    console.error("Get Employee Preferences Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch employee preferences",
    });
  }
};

// GET PREFERENCE BY ID
export const getEmployeePreferenceById = async (
  req: Request,
  res: Response
) => {
  try {
    const preference = await prisma.employeePreference.findUnique({
      where: { id: String(req.params.id) },
      include: {
        employee: true,
        brand: true,
        process: true,
      },
    });

    if (!preference) {
      return res.status(404).json({
        success: false,
        message: "Employee preference not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: preference,
    });
  } catch (error) {
    console.error("Get Employee Preference Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch employee preference",
    });
  }
};

// UPDATE PREFERENCE WEIGHT OR ACTIVE STATUS
export const updateEmployeePreference = async (
  req: Request,
  res: Response
) => {
  const validation = updateEmployeePreferenceSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid preference update",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const preference = await prisma.employeePreference.update({
      where: { id: String(req.params.id) },
      data: validation.data,
      include: {
        employee: true,
        brand: true,
        process: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Employee preference updated successfully",
      data: preference,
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
        message: "Employee preference not found",
      });
    }

    console.error("Update Employee Preference Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update employee preference",
    });
  }
};
