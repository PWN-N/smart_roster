
import { Router } from "express";

import {
  createOperatingCalendar,
  getOperatingCalendars,
  getOperatingCalendarById,
} from "../controllers/operatingCalendar.controller.js";

const router = Router();

// POST /api/operating-calendars
router.post("/", createOperatingCalendar);

// GET /api/operating-calendars
router.get("/", getOperatingCalendars);

// GET /api/operating-calendars/:id
router.get("/:id", getOperatingCalendarById);

export default router;
