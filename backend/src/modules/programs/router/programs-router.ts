import type { FastifyInstance } from "fastify";
import {
  chooseLibrary,
  createExercise,
  createIndividual,
  createLibrary,
  getById,
  listExercises,
  listLibrary,
  listMine,
  releaseMine,
  updateExercise,
  updateLibrary,
} from "../controller/programs-controller.js";
import {
  createExerciseSchema,
  exercisesSchema,
  individualProgramSchema,
  libraryProgramSchema,
  libraryProgramsSchema,
  myProgramsSchema,
  programParamsSchema,
  selectProgramSchema,
  updateExerciseSchema,
  updateLibraryProgramSchema,
} from "../schema/programs-schema.js";

export function registerProgramsRoutes(app: FastifyInstance): void {
  app.get("/api/programs/library", { schema: libraryProgramsSchema }, listLibrary);
  app.post("/api/programs/library", { schema: libraryProgramSchema }, createLibrary);
  app.patch("/api/programs/library/:id", { schema: updateLibraryProgramSchema }, updateLibrary);
  app.get("/api/programs/mine", { schema: myProgramsSchema }, listMine);
  app.get("/api/exercises", { schema: exercisesSchema }, listExercises);
  app.post("/api/exercises", { schema: createExerciseSchema }, createExercise);
  app.patch("/api/exercises/:id", { schema: updateExerciseSchema }, updateExercise);
  app.post("/api/programs/individual", { schema: individualProgramSchema }, createIndividual);
  app.post("/api/programs/:id/select", { schema: selectProgramSchema }, chooseLibrary);
  app.delete("/api/programs/:id", { schema: programParamsSchema }, releaseMine);
  app.get("/api/programs/:id", { schema: programParamsSchema }, getById);
}
