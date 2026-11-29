import type { FastifyInstance } from "fastify";
import { current, login, logout, register } from "../controller/auth-controller.js";
import { loginSchema, registerSchema, sessionSchema } from "../schema/auth-schema.js";

export function registerAuthRoutes(app: FastifyInstance): void {
  app.post("/api/register", { schema: registerSchema }, register);
  app.post("/api/login", { schema: loginSchema }, login);
  app.get("/api/me", { schema: sessionSchema }, current);
  app.post("/api/logout", logout);
}
