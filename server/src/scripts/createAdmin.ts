import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";

const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
const name = process.env.ADMIN_BOOTSTRAP_NAME?.trim() || "Smart Roster Admin";
if (!email || !password || password.length < 12) throw new Error("Set ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD (at least 12 characters)");
try {
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({ where: { email }, data: { role: "ADMIN", isActive: true, passwordHash, name } });
    console.log("Admin account credentials updated.");
  } else {
    await prisma.user.create({ data: { email, name, passwordHash, role: "ADMIN" } });
    console.log("Admin account created.");
  }
} finally { await prisma.$disconnect(); }
