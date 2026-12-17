import type { FastifyReply, FastifyRequest } from "fastify";
import { readUserId } from "../../auth/user-cookie.js";
import type { ProgressQuery } from "../schema/progress-schema.js";
import { ProgressPeriodRejected, progressForUser } from "../service/progress-service.js";

export async function progressMine(
  request: FastifyRequest<{ Querystring: ProgressQuery }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    const progress = await progressForUser(userId, request.query.from, request.query.to);
    await reply.send(progress);
  } catch (error) {
    if (error instanceof ProgressPeriodRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}
