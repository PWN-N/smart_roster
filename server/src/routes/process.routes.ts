
import { Router } from "express";

import {
  createProcess,
  getProcesses,
  getProcessById,
  updateProcess,
  deleteProcess,
} from "../controllers/process.controller.js";

const router = Router();

router.post("/", createProcess);
router.get("/", getProcesses);
router.get("/:id", getProcessById);
router.put("/:id", updateProcess);
router.delete("/:id", deleteProcess);

export default router;
