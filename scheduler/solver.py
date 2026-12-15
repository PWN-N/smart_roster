
import calendar
from collections import defaultdict
from datetime import date, timedelta

from ortools.sat.python import cp_model  # pyright: ignore[reportMissingImports]


def parse_date(value):
    if not value:
        return None
    if isinstance(value, date):
        return value
    return date.fromisoformat(str(value)[:10])


def month_dates(year, month):
    number_of_days = calendar.monthrange(year, month)[1]
    return [
        date(year, month, day)
        for day in range(1, number_of_days + 1)
    ]


def weekday_name(day):
    return day.strftime("%A").upper()


def applicable(rule, employee, assignment):
    scope = rule["scope"]

    if scope == "COMPANY":
        return True

    if scope == "POD":
        return employee.get("podId") == rule.get("podId")

    if scope == "BRAND":
        return assignment["brandId"] == rule.get("brandId")

    if scope == "PROCESS":
        return assignment["processId"] == rule.get("processId")

    return False


def is_employee_unavailable(employee_id, day, data):
    # Approved leave blocks scheduling.
    for leave in data["leaves"]:
        if (
            leave["employeeId"] == employee_id
            and leave["status"] == "APPROVED"
        ):
            start = parse_date(leave["startDate"])
            end = parse_date(leave["endDate"])

            if start <= day <= end:
                return True

    # Weekly offs apply only within their effective period.
    for off in data["weekly_offs"]:
        if off["employeeId"] != employee_id:
            continue

        start = parse_date(off["effectiveFrom"])
        end = parse_date(off.get("effectiveTo"))

        if (
            weekday_name(day) == off["weekday"]
            and start <= day
            and (end is None or day <= end)
        ):
            return True

    # A previously consumed comp-off blocks its used date.
    for comp in data["comp_offs"]:
        if (
            comp["employeeId"] == employee_id
            and comp["status"] == "USED"
            and comp.get("usedDate")
            and parse_date(comp["usedDate"]) == day
        ):
            return True

    return False


def calendar_requirement(assignment, day, calendars):
    calendar_record = next(
        (
            c for c in calendars
            if c["brandId"] == assignment["brandId"]
            and c["processId"] == assignment["processId"]
            and c.get("isActive", True)
        ),
        None,
    )

    if not calendar_record:
        return None, "MISSING_CALENDAR"

    weekday = weekday_name(day)

    rule = next(
        (
            r for r in calendar_record["dayRules"]
            if r["weekday"] == weekday
        ),
        None,
    )

    if not rule:
        return None, "MISSING_WEEKDAY_RULE"

    operating = rule["isOperating"]
    minimum = rule["minimumStaff"]

    # Date-specific calendar exceptions override weekday rules.
    for exception in calendar_record.get("exceptions", []):
        if parse_date(exception["date"]) == day:
            operating = exception["isOperatingDay"]

            if exception.get("minimumStaff") is not None:
                minimum = exception["minimumStaff"]

            break

    if not operating:
        return 0, None

    return minimum, None


def generate_roster(data):
    model = cp_model.CpModel()

    year = data["year"]
    month = data["month"]

    days = month_dates(year, month)
    month_key = f"{year}-{month:02d}"
    context_months = set(data.get("context_months", []))
    context_days = defaultdict(set)
    for entry in data.get("context_entries", []):
        context_days[entry["assignment"]["employeeId"]].add(parse_date(entry["date"]))
    known_context_dates = set()
    for context_month in context_months:
        context_year, context_number = map(int, context_month.split("-"))
        known_context_dates.update(month_dates(context_year, context_number))
    context_limitations = []
    for adjacent in (date(year, month, 1) - timedelta(days=1), date(year, month, len(days)) + timedelta(days=1)):
        adjacent_key = adjacent.strftime("%Y-%m")
        if adjacent_key not in context_months:
            context_limitations.append(f"No published roster context for adjacent month {adjacent_key}; cross-month weekly/consecutive limits cannot be fully verified.")

    employees = {
        employee["id"]: employee
        for employee in data["employees"]
        if employee["status"] == "ACTIVE"
    }

    assignments = [
        assignment for assignment in data["assignments"]
        if assignment["isActive"]
        and assignment["employeeId"] in employees
        and assignment.get("brand", {}).get("isActive", True)
        and assignment.get("process", {}).get("isActive", True)
    ]

    if not assignments:
        return {
            "status": "INFEASIBLE",
            "entries": [],
            "limitations": context_limitations,
            "conflicts": [{
                "code": "NO_ACTIVE_ASSIGNMENTS",
                "message": "No active employee assignments are available.",
                "severity": "ERROR",
            }],
        }

    # x[(assignment_id, date)] = 1 means scheduled.
    x = {}

    assignment_by_id = {
        assignment["id"]: assignment
        for assignment in assignments
    }

    assignments_by_employee = defaultdict(list)
    assignments_by_pair = defaultdict(list)

    for assignment in assignments:
        assignments_by_employee[
            assignment["employeeId"]
        ].append(assignment)

        assignments_by_pair[
            (assignment["brandId"], assignment["processId"])
        ].append(assignment)

    # Build operating requirements.
    requirements = {}
    configuration_conflicts = []

    for pair, pair_assignments in assignments_by_pair.items():
        for day in days:
            minimum, error = calendar_requirement(
                pair_assignments[0],
                day,
                data["calendars"],
            )

            if error:
                configuration_conflicts.append({
                    "code": error,
                    "date": day.isoformat(),
                    "brandId": pair[0],
                    "processId": pair[1],
                    "severity": "ERROR",
                    "message": (
                        "Operating calendar or weekday rule "
                        "is missing for this Brand-Process."
                    ),
                })
            else:
                requirements[(pair, day)] = minimum

    if configuration_conflicts:
        return {
            "status": "INVALID_CONFIGURATION",
            "entries": [],
            "conflicts": configuration_conflicts,
        }

    # Create variables only for assignments on available days.
    for assignment in assignments:
        employee_id = assignment["employeeId"]

        for day in days:
            if is_employee_unavailable(employee_id, day, data):
                continue

            x[(assignment["id"], day)] = model.NewBoolVar(
                f"assignment_{assignment['id']}_{day.isoformat()}"
            )

    # Every employee can have at most one assignment per day.
    for employee_id, employee_assignments in assignments_by_employee.items():
        for day in days:
            daily_vars = [
                x[(a["id"], day)]
                for a in employee_assignments
                if (a["id"], day) in x
            ]

            if daily_vars:
                model.Add(sum(daily_vars) <= 1)

    # Minimum staffing for every operating Brand-Process-date.
    for (pair, day), minimum in requirements.items():
        if minimum == 0:
            continue

        pair_assignments = assignments_by_pair[pair]

        eligible_vars = [
            x[(a["id"], day)]
            for a in pair_assignments
            if (a["id"], day) in x
        ]

        model.Add(sum(eligible_vars) >= minimum)

    # Weekly assignment limits and maximum consecutive workdays.
    employee_work = {}

    for employee_id, employee_assignments in assignments_by_employee.items():
        for day in days:
            daily_vars = [
                x[(a["id"], day)]
                for a in employee_assignments
                if (a["id"], day) in x
            ]

            work = model.NewBoolVar(
                f"work_{employee_id}_{day.isoformat()}"
            )

            if daily_vars:
                model.AddMaxEquality(work, daily_vars)
            else:
                model.Add(work == 0)

            employee_work[(employee_id, day)] = work

        employee_rules = [
            rule for rule in data["rules"]
            if rule.get("isActive", True)
            and any(
                applicable(rule, employees[employee_id], a)
                for a in employee_assignments
            )
        ]

        # Maximum consecutive workdays include fixed entries in adjacent published rosters.
        for rule in employee_rules:
            maximum = rule.get("maxConsecutiveWorkDays")

            if maximum:
                window_size = maximum + 1
                timeline_start = days[0] - timedelta(days=maximum)
                timeline = [timeline_start + timedelta(days=i) for i in range(len(days) + 2 * maximum)]
                for start in range(len(timeline) - maximum):
                    window = timeline[start:start + window_size]
                    if not any(day in days for day in window):
                        continue
                    terms = []
                    complete = True
                    for day in window:
                        if (employee_id, day) in employee_work:
                            terms.append(employee_work[(employee_id, day)])
                        elif day in known_context_dates:
                            terms.append(int(day in context_days[employee_id]))
                        else:
                            complete = False
                            break
                    if complete:
                        model.Add(sum(terms) <= maximum)

        # Weekly limits use complete Monday-Sunday weeks, with published adjacent
        # roster entries fixed as context. Missing context is surfaced in the result.
        week_groups = defaultdict(list)

        for day in days:
            monday = day - timedelta(days=day.weekday())
            week_groups[monday] = [monday + timedelta(days=offset) for offset in range(7)]

        for rule in employee_rules:
            max_week = rule.get("maxAssignmentsPerWeek")
            min_off = rule.get("minDaysOffPerWeek")

            for monday, week_days in week_groups.items():
                known_week = all(d in days or d in known_context_dates for d in week_days)
                month_terms = [employee_work[(employee_id, d)] for d in week_days if (employee_id, d) in employee_work]
                fixed_context = sum(d in context_days[employee_id] for d in week_days if d not in days and d in known_context_dates)

                if max_week is not None and known_week:
                    model.Add(sum(month_terms) + fixed_context <= max_week)

                if min_off is not None and known_week:
                    model.Add(
                        sum(month_terms) + fixed_context <= 7 - min_off
                    )

    # Soft preferences: minimize weighted violations.
    penalties = []

    for preference in data["preferences"]:
        if not preference.get("isActive", True):
            continue

        employee_id = preference["employeeId"]

        if employee_id not in employees:
            continue

        weight = preference.get("weight", 3)
        preference_type = preference["type"]

        matching_days = []

        for day in days:
            matches = (
                preference.get("date")
                and parse_date(preference["date"]) == day
            ) or (
                preference.get("weekday")
                and preference["weekday"] == weekday_name(day)
            )

            if matches:
                matching_days.append(day)

        if preference_type in (
            "PREFERRED_DAY_OFF",
            "PREFERRED_WORK_DAY",
        ):
            for day in matching_days:
                work = employee_work[(employee_id, day)]

                if preference_type == "PREFERRED_DAY_OFF":
                    penalties.append(weight * work)
                else:
                    penalties.append(weight * (1 - work))

        elif preference_type in (
            "PREFERRED_BRAND",
            "PREFERRED_PROCESS",
        ):
            preferred_assignments = [
                a for a in assignments_by_employee[employee_id]
                if (
                    preference_type == "PREFERRED_BRAND"
                    and a["brandId"] == preference.get("brandId")
                ) or (
                    preference_type == "PREFERRED_PROCESS"
                    and a["processId"] == preference.get("processId")
                )
            ]

            preferred_vars = [
                x[(a["id"], day)]
                for a in preferred_assignments
                for day in days
                if (a["id"], day) in x
            ]

            all_vars = [
                x[(a["id"], day)]
                for a in assignments_by_employee[employee_id]
                for day in days
                if (a["id"], day) in x
            ]

            # Penalize working on other assignments when a
            # preferred brand/process assignment was available.
            if preferred_vars:
                for day in days:
                    preferred_today = [
                        x[(a["id"], day)]
                        for a in preferred_assignments
                        if (a["id"], day) in x
                    ]

                    all_today = [
                        x[(a["id"], day)]
                        for a in assignments_by_employee[employee_id]
                        if (a["id"], day) in x
                    ]

                    if all_today:
                        preferred_today_sum = sum(preferred_today)
                        penalties.append(
                            weight * (sum(all_today) - preferred_today_sum)
                        )

    model.Minimize(sum(penalties) if penalties else 0)

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 30
    solver.parameters.num_search_workers = 8

    status = solver.Solve(model)

    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return {
            "status": "INFEASIBLE",
            "entries": [],
            "conflicts": [{
                "code": "SCHEDULING_INFEASIBLE",
                "severity": "ERROR",
                "message": (
                    "No valid roster satisfies all hard constraints. "
                    "Review staffing requirements, employee availability, "
                    "assignments and scheduling rules."
                ),
            }],
        }

    entries = []

    for (assignment_id, day), variable in x.items():
        if solver.Value(variable) == 1:
            assignment = assignment_by_id[assignment_id]

            entries.append({
                "assignmentId": assignment_id,
                "employeeId": assignment["employeeId"],
                "brandId": assignment["brandId"],
                "processId": assignment["processId"],
                "date": day.isoformat(),
                "source": "GENERATED",
                "status": "SCHEDULED",
            })

    return {
        "status": (
            "OPTIMAL" if status == cp_model.OPTIMAL else "FEASIBLE"
        ),
        "entries": entries,
        "conflicts": [],
        "objectiveValue": solver.ObjectiveValue(),
        "message": "Roster generated successfully.",
        "limitations": context_limitations,
    }
