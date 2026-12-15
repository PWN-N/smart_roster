
import { Router } from "express";

import {
  createPod,
  getPods,
  getPodById,
  updatePod,
  deletePod,
  updatePodMembers,
} from "../controllers/pod.controller.js";

const router = Router();

router.post("/", createPod);
router.get("/", getPods);
router.get("/:id", getPodById);
router.put("/:id", updatePod);
router.put("/:id/members", updatePodMembers);
router.delete("/:id", deletePod);

export default router;
