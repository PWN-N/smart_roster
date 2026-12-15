
import { spawn } from "node:child_process";
import { resolve } from "node:path";

import { prisma } from "../config/prisma.js";

type GenerateRosterInput = {
  year: number;
  month: number;
};

function runPythonScheduler(payload: unknown): Promise<any> {
  return new Promise((resolvePromise, reject) => {
    const schedulerDirectory = resolve(process.cwd(), "../scheduler");

    const pythonExecutable = process.env.PYTHON_EXECUTABLE
      ? resolve(process.env.PYTHON_EXECUTABLE)
      : resolve(schedulerDirectory, ".venv/bin/python");

    const scriptPath = resolve(schedulerDirectory, "main.py");

    const child = spawn(pythonExecutable, [scriptPath], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      reject(error);
    });

    child.on("close", (code) => {
      if (code !== 0) {
        reject(
          new Error(stderr || `Scheduler exited with code ${code}`)
        );
        return;
      }

      try {
        resolvePromise(JSON.parse(stdout));
      } catch {
        reject(
          new Error(`Invalid scheduler response: ${stdout}`)
        );
      }
    });

    child.stdin.end(JSON.stringify(payload));
  });
}

export async function generateMonthlyRoster(
  input: GenerateRosterInput
) {
  const { year, month } = input;

  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const endDate = new Date(Date.UTC(year, month, 0));

  const [
    employees,
    assignments,
    calendars,
    leaves,
    weeklyOffs,
    compOffs,
    rules,
    preferences,
  ] = await Promise.all([
    prisma.employee.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        employeeCode: true,
        status: true,
        podId: true,
      },
    }),

    prisma.employeeAssignment.findMany({
      where: { isActive: true, employee: { status: "ACTIVE" }, brand: { isActive: true }, process: { isActive: true } },
      select: {
        id: true,
        employeeId: true,
        brandId: true,
        processId: true,
        isActive: true,
        brand: { select: { isActive: true } },
        process: { select: { isActive: true } },
      },
    }),

    prisma.operatingCalendar.findMany({
      where: { isActive: true },
      include: {
        dayRules: true,
        exceptions: true,
      },
    }),

    prisma.leave.findMany({
      where: {
        status: "APPROVED",
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
    }),

    prisma.weeklyOff.findMany({
      where: {
        effectiveFrom: { lte: endDate },
        OR: [
          { effectiveTo: null },
          { effectiveTo: { gte: startDate } },
        ],
      },
    }),

    prisma.compOff.findMany({
      where: {
        status: "USED",
        usedDate: {
          gte: startDate,
          lte: endDate,
        },
      },
    }),

    prisma.schedulingRule.findMany({
      where: {
        isActive: true,
        OR: [
          { effectiveFrom: null },
          { effectiveFrom: { lte: endDate } },
        ],
        AND: [
          {
            OR: [
              { effectiveTo: null },
              { effectiveTo: { gte: startDate } },
            ],
          },
        ],
      },
    }),

    prisma.employeePreference.findMany({
      where: { isActive: true },
    }),
  ]);

  const previousMonth = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const nextMonth = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  const contextRosters = await prisma.roster.findMany({ where: { status: "PUBLISHED", OR: [previousMonth, nextMonth] }, select: { year: true, month: true } });
  const payload = {
    year,
    month,
    employees,
    assignments,
    calendars,
    leaves,
    weekly_offs: weeklyOffs,
    comp_offs: compOffs,
    rules,
    preferences,
    context_entries: await prisma.rosterEntry.findMany({
      where: {
        status: "SCHEDULED",
        roster: {
          status: "PUBLISHED",
          OR: [
            previousMonth,
            nextMonth,
          ],
        },
      },
      select: { assignmentId: true, date: true, assignment: { select: { employeeId: true } } },
    }),
    context_months: contextRosters.map((roster) => `${roster.year}-${String(roster.month).padStart(2, "0")}`),
  };

  return runPythonScheduler(payload);
}
