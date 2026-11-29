import type { FastifyReply, FastifyRequest } from "fastify";

const userCookieName = "userId";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  signed: true,
};

export function readUserId(request: FastifyRequest): number | null {
  const raw = request.cookies[userCookieName];
  if (!raw) {
    return null;
  }

  const unsigned = request.unsignCookie(raw);
  if (!unsigned.valid) {
    return null;
  }

  const id = Number(unsigned.value);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

export function setUserCookie(reply: FastifyReply, id: number): void {
  reply.setCookie(userCookieName, String(id), {
    ...cookieOptions,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearUserCookie(reply: FastifyReply): void {
  reply.clearCookie(userCookieName, { path: "/" });
}
