
import { Router } from "express";

import {
  createLeave,
  getLeaves,
  getLeaveById,
  updateLeaveStatus,
} from "../controllers/leave.controller.js";

const router = Router();

router.post("/", createLeave);
router.get("/", getLeaves);
router.get("/:id", getLeaveById);
router.patch("/:id/status", updateLeaveStatus);

export default router;
