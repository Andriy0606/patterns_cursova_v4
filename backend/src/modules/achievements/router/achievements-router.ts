import type { FastifyInstance } from "fastify";
import {
  createAchievement,
  destroyAchievement,
  listAchievements,
  listMine,
  updateAchievement,
} from "../controller/achievements-controller.js";
import {
  achievementsSchema,
  createAchievementSchema,
  deleteAchievementSchema,
  myAchievementsSchema,
  updateAchievementSchema,
} from "../schema/achievements-schema.js";

export function registerAchievementRoutes(app: FastifyInstance): void {
  app.get("/api/achievements/mine", { schema: myAchievementsSchema }, listMine);
  app.get("/api/achievements", { schema: achievementsSchema }, listAchievements);
  app.post("/api/achievements", { schema: createAchievementSchema }, createAchievement);
  app.patch("/api/achievements/:id", { schema: updateAchievementSchema }, updateAchievement);
  app.delete("/api/achievements/:id", { schema: deleteAchievementSchema }, destroyAchievement);
}
