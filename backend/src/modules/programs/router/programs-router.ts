import type { FastifyInstance } from "fastify";
import { getById, listLibrary } from "../controller/programs-controller.js";
import { libraryProgramsSchema, programParamsSchema } from "../schema/programs-schema.js";

export function registerProgramsRoutes(app: FastifyInstance): void {
  app.get("/api/programs/library", { schema: libraryProgramsSchema }, listLibrary);
  app.get("/api/programs/:id", { schema: programParamsSchema }, getById);
}
