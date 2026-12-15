import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import healthRoutes from "./routes/health.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import brandRoutes from "./routes/brand.routes.js";
import processRoutes from "./routes/process.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/processes", processRoutes);

app.listen(PORT, () => {
  console.log(`Smart Roster server running on port ${PORT}`);
});