
import { Router } from "express";
import {
  archiveRoster, detectConflicts, editRosterEntry, generateRoster, getBrandRoster,
  getEmployeeRoster, getPodRoster, getProcessRoster, getRoster, getRosterCalendar,
  listConflicts, listRosters, publishRoster, repairRoster, resolveConflict,
} from "../controllers/roster.controller.js";

const router = Router();

router.post("/generate", generateRoster);
router.get("/", listRosters);
router.get("/:id/calendar", getRosterCalendar);
router.get("/:id/employees/:employeeId", getEmployeeRoster);
router.get("/:id/pods/:podId", getPodRoster);
router.get("/:id/brands/:brandId", getBrandRoster);
router.get("/:id/processes/:processId", getProcessRoster);
router.post("/:id/publish", publishRoster);
router.post("/:id/archive", archiveRoster);
router.post("/:id/conflicts/detect", detectConflicts);
router.get("/:id/conflicts", listConflicts);
router.patch("/:rosterId/conflicts/:conflictId/resolve", resolveConflict);
router.patch("/:rosterId/entries/:entryId", editRosterEntry);
router.post("/:id/repair", repairRoster);
router.get("/:id", getRoster);

export default router;
