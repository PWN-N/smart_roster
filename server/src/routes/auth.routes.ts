import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate, AuthConfigurationError, cookieName, cookieOptions, requireSameOrigin } from "../middleware/auth.js";
import { loginWithCredentials, type LoginResult } from "../services/auth.service.js";

const router = Router();
const safeUser = (user: { id: string; name: string; email: string; role: "ADMIN" | "USER" }) => ({ id: user.id, name: user.name, email: user.email, role: user.role });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { success: false, message: "Too many attempts. Please try again later." } });
const emailSchema = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const passwordSchema = z.string().min(8).max(128).regex(/[a-z]/, "Include a lowercase letter").regex(/[A-Z]/, "Include an uppercase letter").regex(/[0-9]/, "Include a number").regex(/[^A-Za-z0-9]/, "Include a symbol");

export type LoginAuthenticator = (email: string, password: string) => Promise<LoginResult>;
export function createLoginRouter(authenticateLogin: LoginAuthenticator = loginWithCredentials) {
  const loginRouter = Router();
  loginRouter.post("/login", authLimiter, requireSameOrigin, async (req, res) => {
    const parsed = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: "Enter a valid email and password" });
    try {
      const result = await authenticateLogin(parsed.data.email, parsed.data.password);
      if (!result) return res.status(401).json({ success: false, message: "Email or password is incorrect" });
      res.cookie(cookieName, result.token, cookieOptions());
      return res.json({ success: true, message: "Signed in successfully", data: safeUser(result.user) });
    } catch (error) {
      if (error instanceof AuthConfigurationError) {
        console.error("Login unavailable: authentication configuration is invalid");
        return res.status(503).json({ success: false, message: "Authentication is temporarily unavailable" });
      }
      console.error("Login failed: internal authentication error");
      return res.status(500).json({ success: false, message: "Unable to sign in" });
    }
  });
  return loginRouter;
}

router.post("/register", authLimiter, requireSameOrigin, async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(1).max(120), email: emailSchema, password: passwordSchema, confirmPassword: z.string() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Please correct the highlighted fields", errors: parsed.error.flatten().fieldErrors });
  const { name, email, password, confirmPassword } = parsed.data;
  if (password !== confirmPassword) return res.status(400).json({ success: false, message: "Passwords do not match" });
  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return res.status(409).json({ success: false, message: "An account with this email already exists" });
    const user = await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12) }, select: { id: true, name: true, email: true, role: true } });
    return res.status(201).json({ success: true, message: "Account created. Please sign in.", data: safeUser(user) });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return res.status(409).json({ success: false, message: "An account with this email already exists" });
    return res.status(500).json({ success: false, message: "Unable to create account" });
  }
});

router.use(createLoginRouter());

router.post("/logout", requireSameOrigin, (_req, res) => res.clearCookie(cookieName, cookieOptions()).json({ success: true, message: "Signed out" }));
router.get("/me", authenticate, (req, res) => res.json({ success: true, data: req.user }));

router.patch("/profile", authenticate, requireSameOrigin, async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(1).max(120), email: emailSchema }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Please provide a valid name and email", errors: parsed.error.flatten().fieldErrors });
  try {
    const user = await prisma.user.update({ where: { id: req.user!.id }, data: parsed.data, select: { id: true, name: true, email: true, role: true } });
    return res.json({ success: true, data: safeUser(user) });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return res.status(409).json({ success: false, message: "An account with this email already exists" });
    return res.status(500).json({ success: false, message: "Unable to update profile" });
  }
});

router.patch("/change-password", authenticate, requireSameOrigin, async (req, res) => {
  const parsed = z.object({ currentPassword: z.string().min(1), newPassword: passwordSchema, confirmPassword: z.string() }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Please provide a valid password", errors: parsed.error.flatten().fieldErrors });
  if (parsed.data.newPassword !== parsed.data.confirmPassword) return res.status(400).json({ success: false, message: "Passwords do not match" });
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) return res.status(400).json({ success: false, message: "Current password is incorrect" });
    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    res.clearCookie(cookieName, cookieOptions());
    return res.json({ success: true, message: "Password changed. Please sign in again." });
  } catch { return res.status(500).json({ success: false, message: "Unable to change password" }); }
});

export default router;
