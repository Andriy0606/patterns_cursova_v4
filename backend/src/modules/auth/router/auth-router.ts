import type { FastifyInstance } from "fastify";
import {
  changeAccountPassword,
  current,
  login,
  logout,
  register,
} from "../controller/auth-controller.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  sessionSchema,
} from "../schema/auth-schema.js";

export function registerAuthRoutes(app: FastifyInstance): void {
  app.post("/api/register", { schema: registerSchema }, register);
  app.post("/api/login", { schema: loginSchema }, login);
  app.post("/api/change-password", { schema: changePasswordSchema }, changeAccountPassword);
  app.get("/api/me", { schema: sessionSchema }, current);
  app.post("/api/logout", logout);
}
