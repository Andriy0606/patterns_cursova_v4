import type { FastifyReply, FastifyRequest } from "fastify";
import { readUserId } from "../../auth/user-cookie.js";
import {
  SessionBodyWeightMissing,
  SessionFinishRejected,
  SessionLoadsMissing,
  SessionNotFound,
  SessionProfileNotFound,
  SessionRecordRejected,
  SessionStartRejected,
  finishUserSession,
  getUserSessions,
  recordSessionBodyWeight,
  recordUserSessionLoad,
  startUserSession,
} from "../service/sessions-service.js";

export async function listMine(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  const sessions = await getUserSessions(userId);
  await reply.send(sessions);
}

export async function startMine(
  request: FastifyRequest<{ Params: { id: number } }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    const session = await startUserSession(userId, request.params.id);
    await reply.send(session);
  } catch (error) {
    if (error instanceof SessionNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof SessionStartRejected) {
      await reply.code(409).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function finishMine(
  request: FastifyRequest<{ Params: { id: number } }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    const session = await finishUserSession(userId, request.params.id);
    await reply.send(session);
  } catch (error) {
    if (error instanceof SessionNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof SessionProfileNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (
      error instanceof SessionBodyWeightMissing ||
      error instanceof SessionLoadsMissing ||
      error instanceof SessionFinishRejected
    ) {
      await reply.code(409).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function weighMine(
  request: FastifyRequest<{ Params: { id: number }; Body: { weight: number } }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    const session = await recordSessionBodyWeight(userId, request.params.id, request.body.weight);
    await reply.send(session);
  } catch (error) {
    if (error instanceof SessionNotFound || error instanceof SessionProfileNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof SessionRecordRejected) {
      await reply.code(error.status).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function recordMine(
  request: FastifyRequest<{ Params: { id: number }; Body: { exerciseId: number; load: number } }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    const session = await recordUserSessionLoad(
      userId,
      request.params.id,
      request.body.exerciseId,
      request.body.load,
    );
    await reply.send(session);
  } catch (error) {
    if (error instanceof SessionNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof SessionRecordRejected) {
      await reply.code(error.status).send({ message: error.message });
      return;
    }
    throw error;
  }
}
