import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import "dotenv/config";
import Fastify from "fastify";
import { registerAchievementRoutes } from "./modules/achievements/router/achievements-router.js";
import { registerAuthRoutes } from "./modules/auth/router/auth-router.js";
import { registerChallengeRoutes } from "./modules/challenges/router/challenges-router.js";
import { registerFriendRoutes } from "./modules/friends/router/friends-router.js";
import { registerProgressRoutes } from "./modules/progress/router/progress-router.js";
import { registerReportRoutes } from "./modules/reports/router/reports-router.js";
import { registerProgramsRoutes } from "./modules/programs/router/programs-router.js";
import { registerSessionsRoutes } from "./modules/sessions/router/sessions-router.js";
import { registerUploadRoutes } from "./modules/uploads/router/uploads-router.js";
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
await app.register(multipart, {
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
});

registerHealthRoute(app);
registerAuthRoutes(app);
registerAchievementRoutes(app);
registerChallengeRoutes(app);
registerFriendRoutes(app);
registerProgramsRoutes(app);
registerProgressRoutes(app);
registerReportRoutes(app);
registerSessionsRoutes(app);
registerUploadRoutes(app);

const port = Number(process.env.PORT ?? 3001);
const host = "127.0.0.1";

await app.listen({ port, host });
