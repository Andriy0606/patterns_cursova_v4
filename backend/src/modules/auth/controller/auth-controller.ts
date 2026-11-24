import type { FastifyReply, FastifyRequest } from "fastify";
import {
  EmailAlreadyRegistered,
  InvalidCredentials,
} from "../repository/auth-repository.js";
import type { LoginBody, RegisterBody } from "../schema/auth-schema.js";
import { loginAccount, registerAccount } from "../service/auth-service.js";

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
    await reply.code(200).send(account);
  } catch (error) {
    if (error instanceof InvalidCredentials) {
      await reply.code(401).send({ message: error.message });
      return;
    }
    throw error;
  }
}
