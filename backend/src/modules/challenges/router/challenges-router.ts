import type { FastifyInstance } from "fastify";
import {
  createChallenge,
  destroyChallenge,
  listChallenges,
  listMine,
  updateChallenge,
} from "../controller/challenges-controller.js";
import {
  challengesSchema,
  createChallengeSchema,
  deleteChallengeSchema,
  myChallengesSchema,
  updateChallengeSchema,
} from "../schema/challenges-schema.js";

export function registerChallengeRoutes(app: FastifyInstance): void {
  app.get("/api/challenges/mine", { schema: myChallengesSchema }, listMine);
  app.get("/api/challenges", { schema: challengesSchema }, listChallenges);
  app.post("/api/challenges", { schema: createChallengeSchema }, createChallenge);
  app.patch("/api/challenges/:id", { schema: updateChallengeSchema }, updateChallenge);
  app.delete("/api/challenges/:id", { schema: deleteChallengeSchema }, destroyChallenge);
}
