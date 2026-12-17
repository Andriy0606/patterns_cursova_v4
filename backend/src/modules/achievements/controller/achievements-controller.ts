import type { FastifyReply, FastifyRequest } from "fastify";
import { findUserById } from "../../auth/repository/auth-repository.js";
import { clearUserCookie, readUserId } from "../../auth/user-cookie.js";
import type { AchievementBody, AchievementParams } from "../schema/achievements-schema.js";
import {
  AchievementNotFound,
  AchievementRejected,
  addAchievement,
  changeAchievement,
  getAchievements,
  getMyAchievements,
  removeAchievement,
} from "../service/achievements-service.js";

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

export async function listAchievements(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }
  await reply.send(await getAchievements());
}

export async function listMine(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const account = await requireUser(request, reply);
  if (!account) {
    return;
  }
  await reply.send(await getMyAchievements(account.id));
}

export async function createAchievement(
  request: FastifyRequest<{ Body: AchievementBody }>,
  reply: FastifyReply,
): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }

  try {
    const achievement = await addAchievement(request.body);
    await reply.code(201).send(achievement);
  } catch (error) {
    if (error instanceof AchievementRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function updateAchievement(
  request: FastifyRequest<{ Params: AchievementParams; Body: AchievementBody }>,
  reply: FastifyReply,
): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }

  try {
    const achievement = await changeAchievement(request.params.id, request.body);
    await reply.send(achievement);
  } catch (error) {
    if (error instanceof AchievementNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof AchievementRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function destroyAchievement(
  request: FastifyRequest<{ Params: AchievementParams }>,
  reply: FastifyReply,
): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }

  try {
    await removeAchievement(request.params.id);
    await reply.send({ id: request.params.id });
  } catch (error) {
    if (error instanceof AchievementNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    throw error;
  }
}
