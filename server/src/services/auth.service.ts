import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { signToken, type SafeUser } from "../middleware/auth.js";

type LoginRecord = SafeUser & { passwordHash: string; isActive: boolean };
export type LoginResult = { user: SafeUser; token: string } | null;
export type LoginDependencies = {
  findUser: (email: string) => Promise<LoginRecord | null>;
  comparePassword: (password: string, hash: string) => Promise<boolean>;
  createToken: (user: SafeUser) => string;
};

const defaultDependencies: LoginDependencies = {
  findUser: (email) => prisma.user.findUnique({ where: { email } }),
  comparePassword: (password, hash) => bcrypt.compare(password, hash),
  createToken: signToken,
};

export async function loginWithCredentials(email: string, password: string, dependencies = defaultDependencies): Promise<LoginResult> {
  const user = await dependencies.findUser(email);
  if (!user || !user.isActive) return null;
  if (!(await dependencies.comparePassword(password, user.passwordHash))) return null;
  const safeUser: SafeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  return { user: safeUser, token: dependencies.createToken(safeUser) };
}
