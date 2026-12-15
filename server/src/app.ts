import express from "express";
import cors from "cors";
import dotenv from "dotenv";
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

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json());

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/processes", processRoutes);
app.use("/api/pods", podRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/operating-calendars", operatingCalendarRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/weekly-offs", weeklyOffRoutes);
app.use("/api/comp-offs", compOffRoutes);
app.use("/api/scheduling-rules", schedulingRuleRoutes);
app.use("/api/employee-preferences", employeePreferenceRoutes);
app.use("/api/rosters", rosterRoutes);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Smart Roster server running on port ${PORT}`);
});
