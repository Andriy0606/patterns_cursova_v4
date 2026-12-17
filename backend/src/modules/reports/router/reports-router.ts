import type { FastifyInstance } from "fastify";
import { adminReports } from "../controller/reports-controller.js";
import { reportsSchema } from "../schema/reports-schema.js";

export function registerReportRoutes(app: FastifyInstance): void {
  app.get("/api/reports", { schema: reportsSchema }, adminReports);
}
