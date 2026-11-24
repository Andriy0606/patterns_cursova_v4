import type { FastifyInstance } from "fastify";
import { login, register } from "../controller/auth-controller.js";
import { loginSchema, registerSchema } from "../schema/auth-schema.js";

export function registerAuthRoutes(app: FastifyInstance): void {
  app.post("/register", { schema: registerSchema }, register);
  app.post("/login", { schema: loginSchema }, login);
}
