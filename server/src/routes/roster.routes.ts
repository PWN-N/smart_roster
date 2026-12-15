
import { Router } from "express";
import { generateRoster } from "../controllers/roster.controller.js";

const router = Router();

router.post("/generate", generateRoster);

export default router;
