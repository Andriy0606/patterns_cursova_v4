import type { FastifyInstance } from "fastify";
import { finishMine, listMine, recordMine, startMine, weighMine } from "../controller/sessions-controller.js";
import {
  finishSessionSchema,
  recordSessionSchema,
  startSessionSchema,
  userSessionsSchema,
  weighSessionSchema,
} from "../schema/sessions-schema.js";

export function registerSessionsRoutes(app: FastifyInstance): void {
  app.get("/api/sessions", { schema: userSessionsSchema }, listMine);
  app.post("/api/sessions/:id/start", { schema: startSessionSchema }, startMine);
  app.post("/api/sessions/:id/finish", { schema: finishSessionSchema }, finishMine);
  app.post("/api/sessions/:id/record", { schema: recordSessionSchema }, recordMine);
  app.post("/api/sessions/:id/weight", { schema: weighSessionSchema }, weighMine);
}
