import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";

export type SafeUser = { id: string; name: string; email: string; role: "ADMIN" | "USER"; employeeId?: string | null };
export class AuthConfigurationError extends Error {
  constructor() { super("JWT_SECRET must contain at least 32 characters"); this.name = "AuthConfigurationError"; }
}
declare global { namespace Express { interface Request { user?: SafeUser } } }

export const cookieName = process.env.AUTH_COOKIE_NAME || "smart_roster_session";
export const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 7 * 24 * 60 * 60 * 1000 });
export function assertAuthConfiguration(secret = process.env.JWT_SECRET): asserts secret is string {
  if (!secret || secret.length < 32) throw new AuthConfigurationError();
}
export function signToken(user: SafeUser) {
  const secret = process.env.JWT_SECRET;
  assertAuthConfiguration(secret);
  return jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as jwt.SignOptions["expiresIn"] });
}
function tokenFrom(req: Request) {
  const header = req.headers.cookie ?? "";
  const pair = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`));
  if (!pair) return undefined;
  try { return decodeURIComponent(pair.slice(cookieName.length + 1)); } catch { return undefined; }
}
export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = tokenFrom(req);
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return res.status(401).json({ success: false, message: "Authentication required" });
  try {
    const claims = jwt.verify(token, secret) as jwt.JwtPayload;
    if (typeof claims.sub !== "string") throw new Error("Invalid session");
    const user = await prisma.user.findUnique({ where: { id: claims.sub }, select: { id: true, name: true, email: true, role: true, isActive: true, employeeId: true } });
    if (!user?.isActive) return res.status(401).json({ success: false, message: "Authentication required" });
    req.user = { id: user.id, name: user.name, email: user.email, role: user.role, employeeId: user.employeeId };
    next();
  } catch { return res.status(401).json({ success: false, message: "Invalid or expired session" }); }
}
export function requireRole(...roles: SafeUser["role"][]) {
  return (req: Request, res: Response, next: NextFunction) => req.user && roles.includes(req.user.role)
    ? next() : res.status(req.user ? 403 : 401).json({ success: false, message: req.user ? "Insufficient permissions" : "Authentication required" });
}
export function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.get("origin");
  const expected = process.env.FRONTEND_URL;
  if (origin && expected && new URL(origin).origin !== new URL(expected).origin) return res.status(403).json({ success: false, message: "Request origin is not allowed" });
  next();
}
