import "dotenv/config";
import Fastify from "fastify";
import { registerAuthRoutes } from "./modules/auth/router/auth-router.js";
import { registerHealthRoute } from "./routes/health.js";

const app = Fastify({
  logger: true,
  ajv: { customOptions: { removeAdditional: false } },
});

registerHealthRoute(app);
registerAuthRoutes(app);

const port = Number(process.env.PORT ?? 3001);
const host = "127.0.0.1";

await app.listen({ port, host });
