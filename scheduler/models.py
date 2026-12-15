
from dataclasses import dataclass
from datetime import date
from typing import Any


@dataclass
class SchedulingInput:
    year: int
    month: int
    employees: list[dict[str, Any]]
    assignments: list[dict[str, Any]]
    calendars: list[dict[str, Any]]
    leaves: list[dict[str, Any]]
    weekly_offs: list[dict[str, Any]]
    comp_offs: list[dict[str, Any]]
    rules: list[dict[str, Any]]
    preferences: list[dict[str, Any]]


@dataclass
class SchedulingResult:
    status: str
    entries: list[dict[str, Any]]
    conflicts: list[dict[str, Any]]
    objective_value: float | None = None
    message: str | None = None
