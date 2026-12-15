
import { Router } from "express";

import {
  createEmployeePreference,
  getEmployeePreferences,
  getEmployeePreferenceById,
  updateEmployeePreference,
} from "../controllers/employeePreference.controller.js";

const router = Router();

router.post("/", createEmployeePreference);
router.get("/", getEmployeePreferences);
router.get("/:id", getEmployeePreferenceById);
router.patch("/:id", updateEmployeePreference);

export default router;
