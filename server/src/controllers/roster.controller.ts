
import { Request, Response } from "express";
import { z } from "zod";

import { prisma } from "../config/prisma.js";
import { generateMonthlyRoster } from "../services/rosterGenerator.service.js";

const generateRosterSchema = z.object({
  year: z.number().int().min(2020).max(2100),
  month: z.number().int().min(1).max(12),
});

export const generateRoster = async (
  req: Request,
  res: Response
) => {
  const validation = generateRosterSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid roster generation request",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { year, month } = validation.data;

  try {
    // 1. Generate the schedule using Python and OR-Tools.
    const result = await generateMonthlyRoster({ year, month });

    // 2. Do not save an invalid or infeasible roster.
    if (result.status === "INFEASIBLE" ||
        result.status === "INVALID_CONFIGURATION") {
      return res.status(422).json({
        success: false,
        message: "A valid roster could not be generated",
        status: result.status,
        conflicts: result.conflicts,
      });
    }

    if (result.status !== "OPTIMAL" &&
        result.status !== "FEASIBLE") {
      return res.status(500).json({
        success: false,
        message: "Roster scheduler failed",
        conflicts: result.conflicts,
      });
    }

    // 3. Save roster and entries together.
    const roster = await prisma.$transaction(async (tx) => {
      const latestRoster = await tx.roster.findFirst({
        where: { year, month },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      const version = (latestRoster?.version ?? 0) + 1;

      const newRoster = await tx.roster.create({
        data: {
          year,
          month,
          version,
          status: "GENERATED",
          generatedAt: new Date(),
        },
      });

      if (result.entries.length > 0) {
        await tx.rosterEntry.createMany({
          data: result.entries.map((entry: any) => ({
            rosterId: newRoster.id,
            assignmentId: entry.assignmentId,
            date: new Date(`${entry.date}T00:00:00.000Z`),
            status: "SCHEDULED",
            source: "GENERATED",
          })),
        });
      }

      return tx.roster.findUnique({
        where: { id: newRoster.id },
        include: {
          entries: {
            include: {
              assignment: {
                include: {
                  employee: true,
                  brand: true,
                  process: true,
                },
              },
            },
            orderBy: { date: "asc" },
          },
          conflicts: true,
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Monthly roster generated successfully",
      solverStatus: result.status,
      objectiveValue: result.objectiveValue,
      data: roster,
    });
  } catch (error) {
    console.error("Generate Roster Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate monthly roster",
    });
  }
};
