
import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";

import {
  createSchedulingRuleSchema,
  updateSchedulingRuleSchema,
} from "../validators/schedulingRule.validator.js";

const ruleInclude = {
  pod: true,
  brand: true,
  process: true,
};

// CREATE SCHEDULING RULE
export const createSchedulingRule = async (
  req: Request,
  res: Response
) => {
  const validation = createSchedulingRuleSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid scheduling rule",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const data = validation.data;

  try {
    // Validate the target entity according to scope.
    if (data.scope === "POD") {
      const pod = await prisma.pod.findUnique({
        where: { id: data.podId! },
      });

      if (!pod) {
        return res.status(404).json({
          success: false,
          message: "Pod not found",
        });
      }
    }

    if (data.scope === "BRAND") {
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

    if (data.scope === "PROCESS") {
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

    const rule = await prisma.schedulingRule.create({
      data: {
        name: data.name,
        scope: data.scope,
        podId: data.scope === "POD" ? data.podId : null,
        brandId: data.scope === "BRAND" ? data.brandId : null,
        processId: data.scope === "PROCESS" ? data.processId : null,

        maxConsecutiveWorkDays: data.maxConsecutiveWorkDays ?? null,
        maxAssignmentsPerWeek: data.maxAssignmentsPerWeek ?? null,
        maxAssignmentsPerDay: data.maxAssignmentsPerDay ?? null,
        minDaysOffPerWeek: data.minDaysOffPerWeek ?? null,

        respectPreferences: data.respectPreferences ?? true,
        allowPreferenceOverrides: data.allowPreferenceOverrides ?? true,
        isActive: data.isActive ?? true,

        effectiveFrom: data.effectiveFrom
          ? new Date(`${data.effectiveFrom}T00:00:00.000Z`)
          : null,

        effectiveTo: data.effectiveTo
          ? new Date(`${data.effectiveTo}T00:00:00.000Z`)
          : null,
      },
      include: ruleInclude,
    });

    return res.status(201).json({
      success: true,
      message: "Scheduling rule created successfully",
      data: rule,
    });
  } catch (error) {
    console.error("Create Scheduling Rule Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create scheduling rule",
    });
  }
};

// GET ALL SCHEDULING RULES
export const getSchedulingRules = async (
  req: Request,
  res: Response
) => {
  try {
    const { scope, isActive } = req.query;

    const rules = await prisma.schedulingRule.findMany({
      where: {
        ...(typeof scope === "string" &&
        ["COMPANY", "POD", "BRAND", "PROCESS"].includes(scope)
          ? {
              scope: scope as "COMPANY" | "POD" | "BRAND" | "PROCESS",
            }
          : {}),
        ...(typeof isActive === "string"
          ? { isActive: isActive === "true" }
          : {}),
      },
      include: ruleInclude,
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      count: rules.length,
      data: rules,
    });
  } catch (error) {
    console.error("Get Scheduling Rules Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch scheduling rules",
    });
  }
};

// GET SCHEDULING RULE BY ID
export const getSchedulingRuleById = async (
  req: Request,
  res: Response
) => {
  try {
    const rule = await prisma.schedulingRule.findUnique({
      where: { id: String(req.params.id) },
      include: ruleInclude,
    });

    if (!rule) {
      return res.status(404).json({
        success: false,
        message: "Scheduling rule not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error("Get Scheduling Rule Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch scheduling rule",
    });
  }
};

// UPDATE SCHEDULING RULE
export const updateSchedulingRule = async (
  req: Request,
  res: Response
) => {
  const validation = updateSchedulingRuleSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid scheduling rule data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const existing = await prisma.schedulingRule.findUnique({
      where: { id: String(req.params.id) },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Scheduling rule not found",
      });
    }

    const data = validation.data;

    const effectiveFrom =
      data.effectiveFrom === undefined
        ? existing.effectiveFrom
        : data.effectiveFrom
          ? new Date(`${data.effectiveFrom}T00:00:00.000Z`)
          : null;

    const effectiveTo =
      data.effectiveTo === undefined
        ? existing.effectiveTo
        : data.effectiveTo
          ? new Date(`${data.effectiveTo}T00:00:00.000Z`)
          : null;

    if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) {
      return res.status(400).json({
        success: false,
        message: "Effective end date cannot be before start date",
      });
    }

    const rule = await prisma.schedulingRule.update({
      where: { id: String(req.params.id) },
      data: {
        ...data,
        effectiveFrom,
        effectiveTo,
      },
      include: ruleInclude,
    });

    return res.status(200).json({
      success: true,
      message: "Scheduling rule updated successfully",
      data: rule,
    });
  } catch (error) {
    console.error("Update Scheduling Rule Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update scheduling rule",
    });
  }
};

// DEACTIVATE SCHEDULING RULE
export const deactivateSchedulingRule = async (
  req: Request,
  res: Response
) => {
  try {
    const rule = await prisma.schedulingRule.update({
      where: { id: String(req.params.id) },
      data: { isActive: false },
    });

    return res.status(200).json({
      success: true,
      message: "Scheduling rule deactivated successfully",
      data: rule,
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
        message: "Scheduling rule not found",
      });
    }

    console.error("Deactivate Scheduling Rule Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to deactivate scheduling rule",
    });
  }
};
