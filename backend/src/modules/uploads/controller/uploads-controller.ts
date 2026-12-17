import type { FastifyReply, FastifyRequest } from "fastify";
import { findUserById } from "../../auth/repository/auth-repository.js";
import { clearUserCookie, readUserId } from "../../auth/user-cookie.js";
import { openUpload } from "../repository/uploads-repository.js";
import { UploadRejected, storeImage } from "../service/uploads-service.js";

async function requireAdmin(request: FastifyRequest, reply: FastifyReply): Promise<boolean> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return false;
  }
  const account = await findUserById(userId);
  if (!account) {
    clearUserCookie(reply);
    await reply.code(401).send({ message: "Потрібно увійти" });
    return false;
  }
  if (account.role !== "admin") {
    await reply.code(403).send({ message: "Це доступно лише адміністратору" });
    return false;
  }
  return true;
}

export async function createUpload(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!(await requireAdmin(request, reply))) {
    return;
  }

  let file;
  try {
    file = await request.file();
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    if (code === "FST_REQ_FILE_TOO_LARGE") {
      await reply.code(400).send({ message: "Файл завеликий" });
      return;
    }
    throw error;
  }

  if (!file) {
    await reply.code(400).send({ message: "Обери файл із фото" });
    return;
  }

  const bytes = await file.toBuffer();
  if (file.file.truncated) {
    await reply.code(400).send({ message: "Файл завеликий" });
    return;
  }

  try {
    const path = await storeImage(bytes, file.mimetype);
    await reply.code(201).send({ path });
  } catch (error) {
    if (error instanceof UploadRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function readUpload(
  request: FastifyRequest<{ Params: { name: string } }>,
  reply: FastifyReply,
): Promise<void> {
  const opened = openUpload(request.params.name);
  if (!opened) {
    await reply.code(404).send({ message: "Фото не знайдено" });
    return;
  }
  await reply.type(opened.type).send(opened.stream);
}
