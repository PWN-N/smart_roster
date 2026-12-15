import { prisma } from "../src/config/prisma.js";
import type { Brand, Employee, Pod, Process } from "../src/generated/prisma/client.js";

const weekdays = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;
type WeekdayName = (typeof weekdays)[number];
const weekdayForProcess: WeekdayName[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
const dateOnly = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day));

const podDefinitions = [
  { name: "Demo Customer Operations", description: "Customer-facing service delivery and account operations." },
  { name: "Demo Technical Support", description: "Technical troubleshooting, escalations, and platform support." },
  { name: "Demo Quality Operations", description: "Quality assurance, auditing, and continuous improvement." },
  { name: "Demo Brand Operations", description: "Brand-specific operations, order flow, and returns coordination." },
] as const;

const brandDefinitions = [
  { name: "Northstar Market", code: "DEMO-NORTHSTAR", description: "Multi-category online marketplace." },
  { name: "Maple & Main", code: "DEMO-MAPLE", description: "Home and lifestyle retailer." },
  { name: "Everwell Health", code: "DEMO-EVERWELL", description: "Consumer health and wellness products." },
  { name: "Cedar House", code: "DEMO-CEDAR", description: "Furniture and home furnishings." },
  { name: "Brightline Mobile", code: "DEMO-BRIGHTLINE", description: "Mobile devices and connected accessories." },
  { name: "Trailhead Outfitters", code: "DEMO-TRAILHEAD", description: "Outdoor clothing and equipment." },
  { name: "Saffron Pantry", code: "DEMO-SAFFRON", description: "Specialty food and grocery delivery." },
  { name: "Harbor & Field", code: "DEMO-HARBOR", description: "Apparel and everyday essentials." },
] as const;

const processDefinitions = [
  { name: "Customer Support", code: "DEMO-SUPPORT", description: "Customer questions and service requests." },
  { name: "Order Processing", code: "DEMO-ORDERS", description: "Order validation, updates, and fulfilment coordination." },
  { name: "Quality Assurance", code: "DEMO-QUALITY", description: "Interaction review and quality checks." },
  { name: "Returns Management", code: "DEMO-RETURNS", description: "Returns, refunds, and replacement processing." },
  { name: "Escalation Handling", code: "DEMO-ESCALATIONS", description: "Complex cases and specialist escalations." },
] as const;

const people = [
  ["Aarav", "Sharma"], ["Ananya", "Iyer"], ["Vihaan", "Mehta"], ["Diya", "Nair"], ["Arjun", "Kapoor"], ["Ishita", "Rao"], ["Reyansh", "Patel"], ["Myra", "Menon"],
  ["Kabir", "Joshi"], ["Aadhya", "Reddy"], ["Advait", "Kulkarni"], ["Saanvi", "Desai"], ["Vivaan", "Pillai"], ["Kiara", "Chatterjee"], ["Dhruv", "Bhat"], ["Sara", "Thomas"],
  ["Rohan", "Malhotra"], ["Tara", "Saxena"], ["Ishaan", "Ghosh"], ["Meera", "Krishnan"], ["Kian", "Sethi"], ["Navya", "Das"], ["Aditya", "Raman"], ["Aanya", "Jain"],
  ["Neil", "Fernandes"], ["Riya", "Chauhan"], ["Manav", "Bose"], ["Avni", "Agarwal"], ["Yash", "Mishra"], ["Pari", "Sundaram"], ["Zoya", "Khan"], ["Om", "Bajaj"],
  ["Nisha", "Verma"], ["Kunal", "Srinivasan"], ["Pooja", "Gill"], ["Samar", "Dutta"],
] as const;

const holidays = [
  { name: "Republic Day", date: dateOnly(2027, 1, 26), description: "National public holiday in India." },
  { name: "Holi", date: dateOnly(2027, 3, 22), description: "Public holiday example; observance varies by state and employer." },
  { name: "Independence Day", date: dateOnly(2027, 8, 15), description: "National public holiday in India." },
  { name: "Gandhi Jayanti", date: dateOnly(2027, 10, 2), description: "National public holiday in India." },
  { name: "Diwali", date: dateOnly(2027, 10, 29), description: "Public holiday example; local observance may vary." },
  { name: "Christmas Day", date: dateOnly(2027, 12, 25), description: "Public holiday example." },
] as const;

async function main() {
  const pods: Pod[] = [];
  for (const definition of podDefinitions) {
    pods.push(await prisma.pod.upsert({
      where: { name: definition.name },
      create: { ...definition },
      update: { description: definition.description },
    }));
  }

  const employees: Employee[] = [];
  for (let index = 0; index < people.length; index += 1) {
    const [firstName, lastName] = people[index]!;
    const pod = pods[Math.floor(index / 9)]!;
    const employeeCode = `DEMO-EMP-${String(index + 1).padStart(3, "0")}`;
    employees.push(await prisma.employee.upsert({
      where: { employeeCode },
      create: {
        employeeCode,
        firstName,
        lastName,
        email: `employee${String(index + 1).padStart(3, "0")}@demo.smartroster.local`,
        phone: `+91${String(9000000000 + index).slice(-10)}`,
        status: "ACTIVE",
        podId: pod.id,
      },
      update: { firstName, lastName, email: `employee${String(index + 1).padStart(3, "0")}@demo.smartroster.local`, phone: `+91${String(9000000000 + index).slice(-10)}`, status: "ACTIVE", podId: pod.id },
    }));
  }
  for (let index = 0; index < pods.length; index += 1) {
    await prisma.pod.update({ where: { id: pods[index]!.id }, data: { leadEmployeeId: employees[index * 9]!.id } });
  }

  const brands: Brand[] = [];
  for (const definition of brandDefinitions) {
    brands.push(await prisma.brand.upsert({ where: { code: definition.code }, create: { ...definition, isActive: true }, update: { name: definition.name, description: definition.description, isActive: true } }));
  }
  const processes: Process[] = [];
  for (const definition of processDefinitions) {
    processes.push(await prisma.process.upsert({ where: { code: definition.code }, create: { ...definition, isActive: true }, update: { name: definition.name, description: definition.description, isActive: true } }));
  }

  const assignmentsByPair = new Map<string, string[]>();
  async function addAssignment(employeeIndex: number, brandIndex: number, processIndex: number, isPrimary: boolean, priority: number) {
    const employee = employees[employeeIndex]!;
    const brand = brands[brandIndex]!;
    const process = processes[processIndex]!;
    const assignment = await prisma.employeeAssignment.upsert({
      where: { employeeId_brandId_processId: { employeeId: employee.id, brandId: brand.id, processId: process.id } },
      create: { employeeId: employee.id, brandId: brand.id, processId: process.id, isActive: true, isPrimary, priority },
      update: { isActive: true, isPrimary, priority },
    });
    const key = `${brandIndex}:${processIndex}`;
    assignmentsByPair.set(key, [...(assignmentsByPair.get(key) ?? []), assignment.id]);
  }

  // Six brands (75%, approximately the requested 80%) have one dedicated owner
  // across all processes. The last two brands have two cross-trained staff each.
  for (let brandIndex = 0; brandIndex < 6; brandIndex += 1) {
    for (let processIndex = 0; processIndex < processes.length; processIndex += 1) {
      await addAssignment(brandIndex, brandIndex, processIndex, true, 1);
    }
  }
  for (let employeeIndex = 6; employeeIndex <= 7; employeeIndex += 1) {
    for (let brandIndex = 6; brandIndex < brands.length; brandIndex += 1) {
      for (let processIndex = 0; processIndex < processes.length; processIndex += 1) {
        await addAssignment(employeeIndex, brandIndex, processIndex, true, 2);
      }
    }
  }
  // Cross-brand support covers the second minimum-staff seat and preserves multi-brand work.
  await addAssignment(8, 0, 0, false, 2);
  await addAssignment(8, 6, 0, false, 3);
  await addAssignment(9, 7, 2, false, 2);
  await addAssignment(9, 5, 2, false, 3);
  // Cross-trained cover handles the dedicated owner's weekly off on that
  // process's operating weekday; the 365-day pair needs two staggered backups.
  await addAssignment(10, 0, 0, false, 2);
  await addAssignment(10, 1, 1, false, 2);
  await addAssignment(11, 2, 2, false, 2);
  await addAssignment(12, 3, 3, false, 2);
  await addAssignment(13, 4, 4, false, 2);
  const desiredAssignmentIds = [...new Set([...assignmentsByPair.values()].flat())];
  // Retain superseded seed assignment rows for history, but deactivate them so
  // rerunning this seed converges to the declared demo staffing model.
  await prisma.employeeAssignment.updateMany({
    where: { employeeId: { in: employees.map((employee) => employee.id) }, brandId: { in: brands.map((brand) => brand.id) }, processId: { in: processes.map((process) => process.id) }, isActive: true, id: { notIn: desiredAssignmentIds } },
    data: { isActive: false },
  });

  const holidayIds = new Map<string, string>();
  for (const holiday of holidays) {
    const existing = await prisma.holiday.findFirst({ where: { name: holiday.name, date: holiday.date } });
    const saved = existing ?? await prisma.holiday.create({ data: holiday });
    holidayIds.set(`${holiday.date.getUTCFullYear()}-${String(holiday.date.getUTCMonth() + 1).padStart(2, "0")}-${String(holiday.date.getUTCDate()).padStart(2, "0")}`, saved.id);
  }

  const calendarIds = new Map<string, string>();
  for (let brandIndex = 0; brandIndex < brands.length; brandIndex += 1) {
    for (let processIndex = 0; processIndex < processes.length; processIndex += 1) {
      const brand = brands[brandIndex]!;
      const process = processes[processIndex]!;
      const name = `${brand.name} — ${process.name} (Demo)`;
      const calendar = await prisma.operatingCalendar.upsert({
        where: { brandId_processId: { brandId: brand.id, processId: process.id } },
        create: { name, brandId: brand.id, processId: process.id, isActive: true },
        update: { name, isActive: true },
      });
      calendarIds.set(`${brandIndex}:${processIndex}`, calendar.id);

      const operationDays = new Set<WeekdayName>([weekdayForProcess[processIndex]!]);
      if (brandIndex === 0 && processIndex === 0) {
        for (const day of weekdays) operationDays.add(day); // 365-day customer support coverage.
      }
      if (brandIndex === 1 && processIndex === 4) operationDays.add("SATURDAY"); // Monday–Saturday brand coverage.
      const minimumStaff = brandIndex === 0 && processIndex === 0 ? 2 : brandIndex === 7 && processIndex === 2 ? 2 : 1;
      for (const weekday of weekdays) {
        const isOperating = operationDays.has(weekday);
        await prisma.operatingDayRule.upsert({
          where: { calendarId_weekday: { calendarId: calendar.id, weekday } },
          create: { calendarId: calendar.id, weekday, isOperating, minimumStaff: isOperating ? minimumStaff : 0 },
          update: { isOperating, minimumStaff: isOperating ? minimumStaff : 0 },
        });
      }

      // One regional brand closes on public holidays; calendars remain active for ordinary operations.
      if (brandIndex === 2 || brandIndex === 1) {
        for (const holiday of holidays) {
          const dateKey = `${holiday.date.getUTCFullYear()}-${String(holiday.date.getUTCMonth() + 1).padStart(2, "0")}-${String(holiday.date.getUTCDate()).padStart(2, "0")}`;
          const holidayId = holidayIds.get(dateKey)!;
          await prisma.calendarException.upsert({
            where: { calendarId_date: { calendarId: calendar.id, date: holiday.date } },
            create: { calendarId: calendar.id, holidayId, date: holiday.date, isOperatingDay: false, minimumStaff: 0, reason: `${holiday.name} closure` },
            update: { holidayId, isOperatingDay: false, minimumStaff: 0, reason: `${holiday.name} closure` },
          });
        }
      }
    }
  }

  const weeklyOffStart = dateOnly(2026, 12, 1);
  const weeklyOffEnd = dateOnly(2027, 12, 31);
  for (let index = 0; index < employees.length; index += 1) {
    const employeeId = employees[index]!.id;
    const weekday = weekdays[index % weekdays.length]!;
    const existing = await prisma.weeklyOff.findFirst({ where: { employeeId, weekday, effectiveFrom: weeklyOffStart } });
    if (existing) await prisma.weeklyOff.update({ where: { id: existing.id }, data: { effectiveTo: weeklyOffEnd } });
    else await prisma.weeklyOff.create({ data: { employeeId, weekday, effectiveFrom: weeklyOffStart, effectiveTo: weeklyOffEnd } });
  }

  const leaveSeed = [
    { employeeIndex: 11, leaveType: "CASUAL" as const, status: "APPROVED" as const, start: dateOnly(2027, 1, 11), end: dateOnly(2027, 1, 12), reason: "Planned family leave — demo" },
    { employeeIndex: 15, leaveType: "SICK" as const, status: "APPROVED" as const, start: dateOnly(2027, 1, 20), end: dateOnly(2027, 1, 21), reason: "Recovery leave — demo" },
    { employeeIndex: 20, leaveType: "EARNED" as const, status: "PENDING" as const, start: dateOnly(2027, 1, 7), end: dateOnly(2027, 1, 8), reason: "Planned annual leave — pending demo" },
    { employeeIndex: 23, leaveType: "CASUAL" as const, status: "REJECTED" as const, start: dateOnly(2026, 12, 22), end: dateOnly(2026, 12, 23), reason: "Rejected schedule request — demo" },
  ];
  for (const leave of leaveSeed) {
    const employeeId = employees[leave.employeeIndex]!.id;
    const existing = await prisma.leave.findFirst({ where: { employeeId, leaveType: leave.leaveType, status: leave.status, startDate: leave.start, endDate: leave.end, reason: leave.reason } });
    if (!existing) await prisma.leave.create({ data: { employeeId, leaveType: leave.leaveType, status: leave.status, startDate: leave.start, endDate: leave.end, reason: leave.reason } });
  }

  const compOffSeed = [
    { employeeIndex: 2, earnedDate: dateOnly(2026, 12, 10), expiryDate: dateOnly(2027, 2, 28), usedDate: null, status: "AVAILABLE" as const, reason: "Peak season support — available demo" },
    { employeeIndex: 9, earnedDate: dateOnly(2026, 11, 12), expiryDate: dateOnly(2027, 1, 31), usedDate: dateOnly(2026, 12, 3), status: "USED" as const, reason: "Weekend coverage — used demo" },
    { employeeIndex: 18, earnedDate: dateOnly(2026, 6, 5), expiryDate: dateOnly(2026, 8, 5), usedDate: null, status: "EXPIRED" as const, reason: "Prior quarter coverage — expired demo" },
  ];
  for (const compOff of compOffSeed) {
    const employeeId = employees[compOff.employeeIndex]!.id;
    const existing = await prisma.compOff.findFirst({ where: { employeeId, earnedDate: compOff.earnedDate, reason: compOff.reason } });
    if (existing) await prisma.compOff.update({ where: { id: existing.id }, data: { expiryDate: compOff.expiryDate, usedDate: compOff.usedDate, status: compOff.status } });
    else await prisma.compOff.create({ data: { employeeId, earnedDate: compOff.earnedDate, expiryDate: compOff.expiryDate, usedDate: compOff.usedDate, status: compOff.status, reason: compOff.reason } });
  }

  const preferenceSeed = [
    { employeeIndex: 0, type: "PREFERRED_DAY_OFF" as const, weekday: "SUNDAY" as const, date: null, brandId: null, processId: null, weight: 4 },
    { employeeIndex: 4, type: "PREFERRED_WORK_DAY" as const, weekday: "MONDAY" as const, date: null, brandId: null, processId: null, weight: 3 },
    { employeeIndex: 8, type: "PREFERRED_BRAND" as const, weekday: null, date: null, brandId: brands[0]!.id, processId: null, weight: 5 },
    { employeeIndex: 12, type: "PREFERRED_PROCESS" as const, weekday: null, date: null, brandId: null, processId: processes[2]!.id, weight: 4 },
    { employeeIndex: 17, type: "PREFERRED_DAY_OFF" as const, weekday: null, date: dateOnly(2027, 1, 26), brandId: null, processId: null, weight: 5 },
    { employeeIndex: 25, type: "PREFERRED_WORK_DAY" as const, weekday: "FRIDAY" as const, date: null, brandId: null, processId: null, weight: 2 },
  ];
  for (const preference of preferenceSeed) {
    const employeeId = employees[preference.employeeIndex]!.id;
    const existing = await prisma.employeePreference.findFirst({ where: { employeeId, type: preference.type, weekday: preference.weekday, date: preference.date, brandId: preference.brandId, processId: preference.processId } });
    if (existing) await prisma.employeePreference.update({ where: { id: existing.id }, data: { weight: preference.weight, isActive: true } });
    else await prisma.employeePreference.create({ data: { employeeId, type: preference.type, weekday: preference.weekday, date: preference.date, brandId: preference.brandId, processId: preference.processId, weight: preference.weight, isActive: true } });
  }

  const ruleDefinitions = [
    { name: "Demo Company Workload Guardrails", scope: "COMPANY" as const, podId: null, brandId: null, processId: null },
    ...pods.map((pod, index) => ({ name: `Demo ${podDefinitions[index]!.name} Workload`, scope: "POD" as const, podId: pod.id, brandId: null, processId: null })),
    ...brands.slice(0, 2).map((brand) => ({ name: `Demo ${brand.name} Staffing Guardrail`, scope: "BRAND" as const, podId: null, brandId: brand.id, processId: null })),
    ...processes.slice(0, 2).map((process) => ({ name: `Demo ${process.name} Workload`, scope: "PROCESS" as const, podId: null, brandId: null, processId: process.id })),
  ];
  for (const rule of ruleDefinitions) {
    const values = { ...rule, maxConsecutiveWorkDays: 5, maxAssignmentsPerWeek: 5, maxAssignmentsPerDay: 1, minDaysOffPerWeek: 2, respectPreferences: true, allowPreferenceOverrides: true, isActive: true, effectiveFrom: null, effectiveTo: null };
    const existing = await prisma.schedulingRule.findFirst({ where: { name: rule.name } });
    if (existing) await prisma.schedulingRule.update({ where: { id: existing.id }, data: values });
    else await prisma.schedulingRule.create({ data: values });
  }

  const seededEmployeeCodes = employees.map((employee) => employee.employeeCode);
  const seededBrandIds = brands.map((brand) => brand.id);
  const seededProcessIds = processes.map((process) => process.id);
  const [employeeCount, podCount, brandCount, processCount, assignmentCount, calendarCount, exceptionCount, leaveCount, weeklyOffCount, compOffCount, preferenceCount, ruleCount] = await Promise.all([
    prisma.employee.count({ where: { employeeCode: { in: seededEmployeeCodes } } }),
    prisma.pod.count({ where: { id: { in: pods.map((pod) => pod.id) } } }),
    prisma.brand.count({ where: { id: { in: seededBrandIds } } }),
    prisma.process.count({ where: { id: { in: seededProcessIds } } }),
    prisma.employeeAssignment.count({ where: { isActive: true, employeeId: { in: employees.map((employee) => employee.id) }, brandId: { in: seededBrandIds }, processId: { in: seededProcessIds } } }),
    prisma.operatingCalendar.count({ where: { brandId: { in: seededBrandIds }, processId: { in: seededProcessIds } } }),
    prisma.calendarException.count({ where: { calendar: { brandId: { in: seededBrandIds } } } }),
    prisma.leave.count({ where: { employeeId: { in: employees.map((employee) => employee.id) }, reason: { contains: "demo" } } }),
    prisma.weeklyOff.count({ where: { employeeId: { in: employees.map((employee) => employee.id) }, effectiveFrom: weeklyOffStart } }),
    prisma.compOff.count({ where: { employeeId: { in: employees.map((employee) => employee.id) }, reason: { contains: "demo" } } }),
    prisma.employeePreference.count({ where: { employeeId: { in: employees.map((employee) => employee.id) } } }),
    prisma.schedulingRule.count({ where: { name: { startsWith: "Demo " } } }),
  ]);

  const activePairs = await prisma.employeeAssignment.findMany({ where: { isActive: true, employee: { status: "ACTIVE" }, brandId: { in: seededBrandIds }, processId: { in: seededProcessIds } }, select: { brandId: true, processId: true, employeeId: true, employee: { select: { status: true } } } });
  console.log("Eligible employees per Brand / Process:");
  for (const brand of brands) {
    const counts = processes.map((process) => ({ process: process.name, count: new Set(activePairs.filter((a) => a.brandId === brand.id && a.processId === process.id && a.employee.status === "ACTIVE").map((a) => a.employeeId)).size }));
    console.log(`  ${brand.name}: ${counts.map((item) => `${item.process}=${item.count}`).join(", ")}`);
  }
  console.log("Eligible employees per Process (across seeded brands):");
  for (const process of processes) console.log(`  ${process.name}: ${new Set(activePairs.filter((a) => a.processId === process.id && a.employee.status === "ACTIVE").map((a) => a.employeeId)).size}`);
  const activeCalendars = await prisma.operatingCalendar.findMany({ where: { brandId: { in: seededBrandIds }, processId: { in: seededProcessIds }, isActive: true }, include: { dayRules: true, exceptions: true } });
  const missingPairs = seededBrandIds.flatMap((brandId) => seededProcessIds.filter((processId) => !activePairs.some((assignment) => assignment.brandId === brandId && assignment.processId === processId)).map((processId) => `${brandId}/${processId}`));
  const invalidRuleCalendars = activeCalendars.filter((calendar) => calendar.dayRules.length !== 7);
  const activeAssignmentRows = await prisma.employeeAssignment.findMany({ where: { isActive: true, employee: { status: "ACTIVE" }, brandId: { in: seededBrandIds }, processId: { in: seededProcessIds } }, include: { employee: { include: { weeklyOffs: true, leaves: true, compOffs: true } } } });
  const schedulerIssues: string[] = [];
  for (const calendar of activeCalendars) {
    const pairAssignments = activeAssignmentRows.filter((assignment) => assignment.brandId === calendar.brandId && assignment.processId === calendar.processId);
    for (let day = 1; day <= 31; day += 1) {
      const date = dateOnly(2027, 1, day);
      const exception = calendar.exceptions.find((item) => item.date.getTime() === date.getTime());
      const weekday = weekdays[(date.getUTCDay() + 6) % 7]!;
      const dayRule = calendar.dayRules.find((item) => item.weekday === weekday);
      if (!dayRule) continue;
      const operating = exception ? exception.isOperatingDay : dayRule.isOperating;
      const minimum = exception?.minimumStaff ?? dayRule.minimumStaff;
      if (!operating || minimum === 0) continue;
      const available = new Set(pairAssignments.filter((assignment) => {
        const employee = assignment.employee;
        if (employee.leaves.some((leave) => leave.status === "APPROVED" && date >= leave.startDate && date <= leave.endDate)) return false;
        if (employee.weeklyOffs.some((off) => off.weekday === weekday && date >= off.effectiveFrom && (!off.effectiveTo || date <= off.effectiveTo))) return false;
        if (employee.compOffs.some((comp) => comp.status === "USED" && comp.usedDate?.getTime() === date.getTime())) return false;
        return true;
      }).map((assignment) => assignment.employeeId));
      if (available.size < minimum) schedulerIssues.push(`${calendar.brandId}/${calendar.processId} on 2027-01-${String(day).padStart(2, "0")}: ${available.size}/${minimum} available`);
    }
  }

  console.log("\nDemo seed summary (seed-owned records)");
  console.log(`Employees: ${employeeCount}`);
  console.log(`Pods: ${podCount}`);
  console.log(`Brands: ${brandCount}`);
  console.log(`Processes: ${processCount}`);
  console.log(`Assignments: ${assignmentCount}`);
  console.log(`Operating calendars: ${calendarCount}`);
  console.log(`Calendar exceptions: ${exceptionCount}`);
  console.log(`Leaves: ${leaveCount}`);
  console.log(`Weekly offs: ${weeklyOffCount}`);
  console.log(`Comp-offs: ${compOffCount}`);
  console.log(`Employee preferences: ${preferenceCount}`);
  console.log(`Scheduling rules: ${ruleCount}`);
  console.log(`Scheduler input check (January 2027): ${missingPairs.length === 0 && invalidRuleCalendars.length === 0 && schedulerIssues.length === 0 ? "PASS" : "FAIL"}`);
  console.log(`Unassigned active Brand/Process pairs: ${missingPairs.length}`);
  console.log(`Calendars without exactly seven weekday rules: ${invalidRuleCalendars.length}`);
  console.log(`Minimum staffing availability issues: ${schedulerIssues.length}`);
  console.log("No roster was generated.");

  if (missingPairs.length || invalidRuleCalendars.length || schedulerIssues.length) {
    throw new Error("Seeded scheduler input validation failed");
  }
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
