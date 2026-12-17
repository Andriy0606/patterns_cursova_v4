import type { FastifyInstance } from "fastify";
import { createUpload, readUpload } from "../controller/uploads-controller.js";
import { createUploadSchema, readUploadSchema } from "../schema/uploads-schema.js";

export function registerUploadRoutes(app: FastifyInstance): void {
  app.post("/api/uploads", { schema: createUploadSchema }, createUpload);
  app.get("/api/uploads/:name", { schema: readUploadSchema }, readUpload);
}
