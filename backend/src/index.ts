import cookie from "@fastify/cookie";
import "dotenv/config";
import Fastify from "fastify";
import { registerAuthRoutes } from "./modules/auth/router/auth-router.js";
import { registerProgramsRoutes } from "./modules/programs/router/programs-router.js";
import { registerSessionsRoutes } from "./modules/sessions/router/sessions-router.js";
import { registerHealthRoute } from "./routes/health.js";

const cookieSecret = process.env.COOKIE_SECRET;
if (!cookieSecret) {
  throw new Error("COOKIE_SECRET is not set");
}

const app = Fastify({
  logger: true,
  ajv: { customOptions: { removeAdditional: false } },
});

await app.register(cookie, { secret: cookieSecret });

registerHealthRoute(app);
registerAuthRoutes(app);
registerProgramsRoutes(app);
registerSessionsRoutes(app);

const port = Number(process.env.PORT ?? 3001);
const host = "127.0.0.1";

await app.listen({ port, host });
