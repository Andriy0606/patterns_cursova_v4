import type { FastifyInstance } from "fastify";
import {
  chooseLibrary,
  createIndividual,
  getById,
  listExercises,
  listLibrary,
  listMine,
  releaseMine,
} from "../controller/programs-controller.js";
import {
  exercisesSchema,
  individualProgramSchema,
  libraryProgramsSchema,
  myProgramsSchema,
  programParamsSchema,
  selectProgramSchema,
} from "../schema/programs-schema.js";

export function registerProgramsRoutes(app: FastifyInstance): void {
  app.get("/api/programs/library", { schema: libraryProgramsSchema }, listLibrary);
  app.get("/api/programs/mine", { schema: myProgramsSchema }, listMine);
  app.get("/api/exercises", { schema: exercisesSchema }, listExercises);
  app.post("/api/programs/individual", { schema: individualProgramSchema }, createIndividual);
  app.post("/api/programs/:id/select", { schema: selectProgramSchema }, chooseLibrary);
  app.delete("/api/programs/:id", { schema: programParamsSchema }, releaseMine);
  app.get("/api/programs/:id", { schema: programParamsSchema }, getById);
}
