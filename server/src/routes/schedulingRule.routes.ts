
import { Router } from "express";

import {
  createSchedulingRule,
  getSchedulingRules,
  getSchedulingRuleById,
  updateSchedulingRule,
  deactivateSchedulingRule,
} from "../controllers/schedulingRule.controller.js";

const router = Router();

router.post("/", createSchedulingRule);
router.get("/", getSchedulingRules);
router.get("/:id", getSchedulingRuleById);
router.put("/:id", updateSchedulingRule);
router.delete("/:id", deactivateSchedulingRule);

export default router;
