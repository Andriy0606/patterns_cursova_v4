import type { FastifyReply, FastifyRequest } from "fastify";
import { findUserById } from "../../auth/repository/auth-repository.js";
import { clearUserCookie, readUserId } from "../../auth/user-cookie.js";
import type { ReportsQuery } from "../schema/reports-schema.js";
import { ReportPeriodRejected, reportsForAdmin } from "../service/reports-service.js";

export async function adminReports(
  request: FastifyRequest<{ Querystring: ReportsQuery }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  const account = await findUserById(userId);
  if (!account) {
    clearUserCookie(reply);
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }
  if (account.role !== "admin") {
    await reply.code(403).send({ message: "Це доступно лише адміністратору" });
    return;
  }

  try {
    const reports = await reportsForAdmin(request.query.from, request.query.to);
    await reply.send(reports);
  } catch (error) {
    if (error instanceof ReportPeriodRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}
