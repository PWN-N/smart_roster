
import { Router } from "express";

import {
  createWeeklyOff,
  getWeeklyOffs,
  updateWeeklyOff,
  deleteWeeklyOff,
} from "../controllers/weeklyOff.controller.js";

const router = Router();

router.post("/", createWeeklyOff);
router.get("/", getWeeklyOffs);
router.put("/:id", updateWeeklyOff);
router.delete("/:id", deleteWeeklyOff);

export default router;
