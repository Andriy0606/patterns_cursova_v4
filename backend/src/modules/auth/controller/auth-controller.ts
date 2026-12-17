import type { FastifyReply, FastifyRequest } from "fastify";
import {
  AccountNotFound,
  EmailAlreadyRegistered,
  InvalidCredentials,
} from "../repository/auth-repository.js";
import type { ChangePasswordBody, LoginBody, RegisterBody } from "../schema/auth-schema.js";
import {
  PasswordRejected,
  accountById,
  changePassword,
  loginAccount,
  registerAccount,
} from "../service/auth-service.js";
import { clearUserCookie, readUserId, setUserCookie } from "../user-cookie.js";

export async function register(
  request: FastifyRequest<{ Body: RegisterBody }>,
  reply: FastifyReply,
): Promise<void> {
  try {
    const account = await registerAccount(request.body);
    await reply.code(201).send({ id: account.id });
  } catch (error) {
    if (error instanceof EmailAlreadyRegistered) {
      await reply.code(409).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function login(
  request: FastifyRequest<{ Body: LoginBody }>,
  reply: FastifyReply,
): Promise<void> {
  try {
    const account = await loginAccount(request.body);
    setUserCookie(reply, account.id);
    await reply.code(200).send(account);
  } catch (error) {
    if (error instanceof InvalidCredentials) {
      await reply.code(401).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function current(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const id = readUserId(request);
  if (id === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  const account = await accountById(id);
  if (!account) {
    clearUserCookie(reply);
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  await reply.send(account);
}

export async function logout(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  clearUserCookie(reply);
  await reply.code(204).send();
}

export async function changeAccountPassword(
  request: FastifyRequest<{ Body: ChangePasswordBody }>,
  reply: FastifyReply,
): Promise<void> {
  try {
    await changePassword(request.body);
    await reply.send({ ok: true });
  } catch (error) {
    if (error instanceof PasswordRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    if (error instanceof AccountNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    throw error;
  }
}
