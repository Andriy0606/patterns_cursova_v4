import type { FastifyInstance } from "fastify";
import { progressMine } from "../controller/progress-controller.js";
import { progressSchema } from "../schema/progress-schema.js";

export function registerProgressRoutes(app: FastifyInstance): void {
  app.get("/api/progress", { schema: progressSchema }, progressMine);
}
