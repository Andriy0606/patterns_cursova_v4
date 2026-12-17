import type { FastifyReply, FastifyRequest } from "fastify";
import { findUserById } from "../../auth/repository/auth-repository.js";
import { clearUserCookie, readUserId } from "../../auth/user-cookie.js";
import type { ChallengeBody, ChallengeParams } from "../schema/challenges-schema.js";
import {
  ChallengeNotFound,
  ChallengeRejected,
  addChallenge,
  changeChallenge,
  getChallenges,
  getMyChallenges,
  removeChallenge,
} from "../service/challenges-service.js";

async function requireUser(request: FastifyRequest, reply: FastifyReply) {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return null;
  }
  const account = await findUserById(userId);
  if (!account) {
    clearUserCookie(reply);
    await reply.code(401).send({ message: "Потрібно увійти" });
    return null;
  }
  return account;
}

async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  const account = await requireUser(request, reply);
  if (!account) {
    return null;
  }
  if (account.role !== "admin") {
    await reply.code(403).send({ message: "Це доступно лише адміністратору" });
    return null;
  }
  return account;
}

export async function listChallenges(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }
  await reply.send(await getChallenges());
}

export async function listMine(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const account = await requireUser(request, reply);
  if (!account) {
    return;
  }
  await reply.send(await getMyChallenges(account.id));
}

export async function createChallenge(
  request: FastifyRequest<{ Body: ChallengeBody }>,
  reply: FastifyReply,
): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }

  try {
    const challenge = await addChallenge(request.body);
    await reply.code(201).send(challenge);
  } catch (error) {
    if (error instanceof ChallengeRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function updateChallenge(
  request: FastifyRequest<{ Params: ChallengeParams; Body: ChallengeBody }>,
  reply: FastifyReply,
): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }

  try {
    const challenge = await changeChallenge(request.params.id, request.body);
    await reply.send(challenge);
  } catch (error) {
    if (error instanceof ChallengeNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof ChallengeRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function destroyChallenge(
  request: FastifyRequest<{ Params: ChallengeParams }>,
  reply: FastifyReply,
): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }

  try {
    await removeChallenge(request.params.id);
    await reply.send({ id: request.params.id });
  } catch (error) {
    if (error instanceof ChallengeNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    throw error;
  }
}
