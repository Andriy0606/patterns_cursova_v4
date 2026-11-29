import bcrypt from "bcryptjs";
import type { LoginBody, RegisterBody } from "../schema/auth-schema.js";
import {
  findUserByEmail,
  findUserById,
  insertUserWithProfile,
  InvalidCredentials,
} from "../repository/auth-repository.js";

export async function registerAccount(body: RegisterBody): Promise<{ id: number }> {
  const passwordHash = await bcrypt.hash(body.password, 10);

  return insertUserWithProfile({
    name: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    passwordHash,
    role: "client",
    gender: body.gender,
    age: body.age,
    height: body.height,
    weight: body.weight,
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
