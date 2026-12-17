import type { FastifyReply, FastifyRequest } from "fastify";
import { findUserById } from "../../auth/repository/auth-repository.js";
import { clearUserCookie, readUserId } from "../../auth/user-cookie.js";
import type {
  AddFriendBody,
  FriendParams,
  FriendsQuery,
  FriendsRatingQuery,
} from "../schema/friends-schema.js";
import {
  FriendNotFound,
  FriendsRejected,
  addFriend,
  friendsRating,
  getClientUsers,
  getMyFriends,
  removeFriend,
} from "../service/friends-service.js";

async function requireClient(request: FastifyRequest, reply: FastifyReply) {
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
  if (account.role !== "client") {
    await reply.code(403).send({ message: "Це доступно лише клієнту" });
    return null;
  }
  return account;
}

export async function listUsers(
  request: FastifyRequest<{ Querystring: FriendsQuery }>,
  reply: FastifyReply,
): Promise<void> {
  const account = await requireClient(request, reply);
  if (!account) {
    return;
  }
  await reply.send(await getClientUsers(account.id, request.query.q ?? ""));
}

export async function listFriends(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const account = await requireClient(request, reply);
  if (!account) {
    return;
  }
  await reply.send(await getMyFriends(account.id));
}

export async function createFriendship(
  request: FastifyRequest<{ Body: AddFriendBody }>,
  reply: FastifyReply,
): Promise<void> {
  const account = await requireClient(request, reply);
  if (!account) {
    return;
  }
  try {
    const friend = await addFriend(account.id, request.body.userId);
    await reply.code(201).send(friend);
  } catch (error) {
    if (error instanceof FriendNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof FriendsRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function destroyFriendship(
  request: FastifyRequest<{ Params: FriendParams }>,
  reply: FastifyReply,
): Promise<void> {
  const account = await requireClient(request, reply);
  if (!account) {
    return;
  }
  try {
    await removeFriend(account.id, request.params.userId);
    await reply.send({ id: request.params.userId });
  } catch (error) {
    if (error instanceof FriendNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function listRating(
  request: FastifyRequest<{ Querystring: FriendsRatingQuery }>,
  reply: FastifyReply,
): Promise<void> {
  const account = await requireClient(request, reply);
  if (!account) {
    return;
  }
  try {
    await reply.send(await friendsRating(account.id, request.query.from, request.query.to));
  } catch (error) {
    if (error instanceof FriendsRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}
