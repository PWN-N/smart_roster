import "dotenv/config";
import express from "express";
import cors from "cors";
import healthRoutes from "./routes/health.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import brandRoutes from "./routes/brand.routes.js";
import processRoutes from "./routes/process.routes.js";
import podRoutes from "./routes/pod.routes.js";
import assignmentRoutes from "./routes/assignment.routes.js";
import operatingCalendarRoutes from "./routes/operatingCalendar.routes.js";
import leaveRoutes from "./routes/leave.routes.js";
import weeklyOffRoutes from "./routes/weeklyOff.routes.js";
import compOffRoutes from "./routes/compOff.routes.js";
import schedulingRuleRoutes from "./routes/schedulingRule.routes.js";
import employeePreferenceRoutes from "./routes/employeePreference.controller.js";
import rosterRoutes from "./routes/roster.routes.js";
import authRoutes from "./routes/auth.routes.js";
import { assertAuthConfiguration, authenticate, requireRole } from "./middleware/auth.js";
import personalRoutes from "./routes/personal.routes.js";
import userAdminRoutes from "./routes/userAdmin.routes.js";

const app = express();
app.set("trust proxy", 1);
const PORT = Number(process.env.PORT || 5000);

const allowedOrigin = process.env.FRONTEND_URL;
app.use(cors({ origin: allowedOrigin || "http://localhost:5173", credentials: true }));
app.use(express.json());

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/my", personalRoutes);
const adminOnly = [authenticate, requireRole("ADMIN")];
app.use("/api/admin/users", ...adminOnly, userAdminRoutes);
app.use("/api/employees", ...adminOnly, employeeRoutes);
app.use("/api/brands", ...adminOnly, brandRoutes);
app.use("/api/processes", ...adminOnly, processRoutes);
app.use("/api/pods", ...adminOnly, podRoutes);
app.use("/api/assignments", ...adminOnly, assignmentRoutes);
app.use("/api/operating-calendars", ...adminOnly, operatingCalendarRoutes);
app.use("/api/leaves", ...adminOnly, leaveRoutes);
app.use("/api/weekly-offs", ...adminOnly, weeklyOffRoutes);
app.use("/api/comp-offs", ...adminOnly, compOffRoutes);
app.use("/api/scheduling-rules", ...adminOnly, schedulingRuleRoutes);
app.use("/api/employee-preferences", ...adminOnly, employeePreferenceRoutes);
app.use("/api/rosters", ...adminOnly, rosterRoutes);

assertAuthConfiguration();

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Smart Roster server running on port ${PORT}`);
});
