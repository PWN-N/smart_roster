
import { Router } from "express";

import {
  createCompOff,
  getCompOffs,
  getCompOffById,
  updateCompOffStatus,
} from "../controllers/compOff.controller.js";

const router = Router();

router.post("/", createCompOff);
router.get("/", getCompOffs);
router.get("/:id", getCompOffById);
router.patch("/:id/status", updateCompOffStatus);

export default router;
