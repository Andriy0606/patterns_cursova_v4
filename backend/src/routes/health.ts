import type { FastifyInstance } from "fastify";
import { checkDatabase, databaseConfigured } from "../db/connection.js";

export function registerHealthRoute(app: FastifyInstance): void {
  app.get("/api/health", async () => {
    if (!databaseConfigured()) {
      return { ok: true, database: "not_configured" };
    }

    try {
      await checkDatabase();
      return { ok: true, database: "up" };
    } catch {
      return { ok: true, database: "down" };
    }
  });
}
