import bcrypt from "bcryptjs";
import { WeightRecord } from "../../../domain/WeightRecord.js";
import { calendarDay } from "../../../domain/TrainingSession.js";
import type { ChangePasswordBody, LoginBody, RegisterBody } from "../schema/auth-schema.js";
import {
  AccountNotFound,
  findUserByEmail,
  findUserById,
  insertUserWithProfile,
  InvalidCredentials,
  updatePasswordByEmail,
} from "../repository/auth-repository.js";

export class PasswordRejected extends Error {}

export async function registerAccount(body: RegisterBody): Promise<{ id: number }> {
  const passwordHash = await bcrypt.hash(body.password, 10);

  const record = new WeightRecord(new Date(), body.weight);
  return insertUserWithProfile({
    name: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    passwordHash,
    role: "client",
    gender: body.gender,
    age: body.age,
    height: body.height,
    weight: record.weight,
    weighedOn: calendarDay(record.date),
  });
}

export async function loginAccount(
  body: LoginBody,
): Promise<{ id: number; name: string; role: string }> {
  const email = body.email.trim().toLowerCase();
  const user = await findUserByEmail(email);

  if (!user) {
    throw new InvalidCredentials();
  }

  const matches = await bcrypt.compare(body.password, user.password);
  if (!matches) {
    throw new InvalidCredentials();
  }

  return { id: user.id, name: user.name, role: user.role };
}

export async function accountById(
  id: number,
): Promise<{ id: number; name: string; role: string } | null> {
  const user = await findUserById(id);
  if (!user) {
    return null;
  }
  return { id: user.id, name: user.name, role: user.role };
}

export async function changePassword(body: ChangePasswordBody): Promise<void> {
  const email = body.email.trim().toLowerCase();
  if (email === "") {
    throw new PasswordRejected("Вкажи пошту");
  }
  if (body.password.length < 8) {
    throw new PasswordRejected("Пароль має бути щонайменше 8 символів");
  }
  if (body.password !== body.passwordConfirm) {
    throw new PasswordRejected("Паролі не збігаються");
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  const updated = await updatePasswordByEmail(email, passwordHash);
  if (!updated) {
    throw new AccountNotFound();
  }
}
