import assert from "node:assert/strict";
import test from "node:test";

process.env.DATABASE_URL ||= "mysql://test:test@127.0.0.1:3306/test";
process.env.JWT_SECRET = "test-only-jwt-secret-that-is-at-least-32-characters";
process.env.JWT_EXPIRES_IN = "7d";
process.env.AUTH_COOKIE_NAME = "smart_roster_session";
process.env.FRONTEND_URL = "https://smart-roster.test";
process.env.NODE_ENV = "production";

const [{ default: express }, { default: request }, { default: bcrypt }, { default: jwt }, authRoutes, authService, authMiddleware] = await Promise.all([
  import("express"), import("supertest"), import("bcryptjs"), import("jsonwebtoken"),
  import("./auth.routes.js"), import("../services/auth.service.js"), import("../middleware/auth.js"),
]);

const password = "Test#Password123";
const passwordHash = await bcrypt.hash(password, 4);
const activeUser = { id: "user-1", name: "Test User", email: "user@example.com", role: "USER" as const, employeeId: null, isActive: true, passwordHash };

function appFor(user = activeUser) {
  const authenticateLogin = (email: string, input: string) => authService.loginWithCredentials(email, input, {
    findUser: async (requestedEmail) => requestedEmail === user.email ? user : null,
    comparePassword: (plain, hash) => bcrypt.compare(plain, hash),
    createToken: authMiddleware.signToken,
  });
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes.createLoginRouter(authenticateLogin));
  return app;
}

const postLogin = (app: ReturnType<typeof express>, body: object) => request(app)
  .post("/api/auth/login")
  .set("Origin", "https://smart-roster.test")
  .send(body);

test("successful login returns safe user data and sets a secure HTTP-only JWT cookie", async () => {
  const response = await postLogin(appFor(), { email: activeUser.email, password });
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data, { id: activeUser.id, name: activeUser.name, email: activeUser.email, role: activeUser.role });
  assert.equal(JSON.stringify(response.body).includes(passwordHash), false);
  const cookie = response.headers["set-cookie"]?.[0];
  assert.ok(cookie);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /Secure/i);
  assert.match(cookie, /SameSite=Lax/i);
  const token = decodeURIComponent(cookie.split(";")[0]!.split("=").slice(1).join("="));
  assert.equal((jwt.verify(token, process.env.JWT_SECRET!) as { sub?: string }).sub, activeUser.id);
});

test("incorrect password returns 401", async () => {
  const response = await postLogin(appFor(), { email: activeUser.email, password: "Wrong#Password123" });
  assert.equal(response.status, 401);
  assert.equal(response.headers["set-cookie"], undefined);
});

test("inactive account returns 401 without checking the password", async () => {
  let compared = false;
  const inactive = { ...activeUser, isActive: false };
  const authenticateLogin = (_email: string, input: string) => authService.loginWithCredentials(inactive.email, input, {
    findUser: async () => inactive,
    comparePassword: async () => { compared = true; return true; },
    createToken: authMiddleware.signToken,
  });
  const app = express(); app.use(express.json()); app.use("/api/auth", authRoutes.createLoginRouter(authenticateLogin));
  const response = await postLogin(app, { email: inactive.email, password });
  assert.equal(response.status, 401);
  assert.equal(compared, false);
});

test("missing JWT secret is identified as a configuration failure and never issues a cookie", async () => {
  const savedSecret = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  try {
    assert.throws(() => authMiddleware.signToken({ id: activeUser.id, name: activeUser.name, email: activeUser.email, role: activeUser.role }), authMiddleware.AuthConfigurationError);
    const response = await postLogin(appFor(), { email: activeUser.email, password });
    assert.equal(response.status, 503);
    assert.equal(response.headers["set-cookie"], undefined);
  } finally {
    process.env.JWT_SECRET = savedSecret;
  }
});
