
import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { createOperatingCalendarSchema } from "../validators/operatingCalendar.validator.js";

// CREATE OPERATING CALENDAR
export const createOperatingCalendar = async (
  req: Request,
  res: Response
) => {
  const validation = createOperatingCalendarSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid operating calendar data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { name, brandId, processId, dayRules } = validation.data;

  try {
    const calendar = await prisma.$transaction(async (tx) => {
      // Check whether the Brand exists and is active.
      const brand = await tx.brand.findFirst({
        where: {
          id: brandId,
          isActive: true,
        },
      });

      if (!brand) {
        throw new Error("BRAND_NOT_FOUND");
      }

      // Check whether the Process exists and is active.
      const process = await tx.process.findFirst({
        where: {
          id: processId,
          isActive: true,
        },
      });

      if (!process) {
        throw new Error("PROCESS_NOT_FOUND");
      }

      // Create the calendar and all seven weekday rules.
      return tx.operatingCalendar.create({
        data: {
          name,
          brandId,
          processId,
          isActive: true,

          dayRules: {
            create: dayRules.map((rule) => ({
              weekday: rule.weekday,
              isOperating: rule.isOperating,
              minimumStaff: rule.minimumStaff,
            })),
          },
        },
        include: {
          brand: true,
          process: true,
          dayRules: {
            orderBy: {
              weekday: "asc",
            },
          },
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Operating calendar created successfully",
      data: calendar,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "BRAND_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Brand not found or inactive",
        });
      }

      if (error.message === "PROCESS_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Process not found or inactive",
        });
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "An operating calendar already exists for this Brand and Process",
      });
    }

    console.error("Create Operating Calendar Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create operating calendar",
    });
  }
};

// GET ALL OPERATING CALENDARS
export const getOperatingCalendars = async (
  req: Request,
  res: Response
) => {
  try {
    const calendars = await prisma.operatingCalendar.findMany({
      include: {
        brand: true,
        process: true,
        dayRules: {
          orderBy: {
            weekday: "asc",
          },
        },
        _count: {
          select: {
            exceptions: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: calendars.length,
      data: calendars,
    });
  } catch (error) {
    console.error("Get Operating Calendars Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch operating calendars",
    });
  }
};

// GET OPERATING CALENDAR BY ID
export const getOperatingCalendarById = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Operating calendar id is required",
      });
    }

    const calendar = await prisma.operatingCalendar.findUnique({
      where: {
        id,
      },
      include: {
        brand: true,
        process: true,
        dayRules: {
          orderBy: {
            weekday: "asc",
          },
        },
        exceptions: {
          include: {
            holiday: true,
          },
          orderBy: {
            date: "asc",
          },
        },
      },
    });

    if (!calendar) {
      return res.status(404).json({
        success: false,
        message: "Operating calendar not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: calendar,
    });
  } catch (error) {
    console.error("Get Operating Calendar Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch operating calendar",
    });
  }
};
