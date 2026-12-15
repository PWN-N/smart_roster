
import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";

export const getHealth = async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "Smart Roster API is running",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Smart Roster API is running, but database connection failed",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
};