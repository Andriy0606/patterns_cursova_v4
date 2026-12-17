import pg from "pg";
import { getPool } from "../../../db/connection.js";

export type NewAccount = {
  name: string;
  email: string;
  passwordHash: string;
  role: "client";
  gender: string;
  age: number;
  height: number;
  weight: number;
  weighedOn: string;
};

export class EmailAlreadyRegistered extends Error {
  constructor() {
    super("Користувач з такою поштою вже є");
  }
}

export class InvalidCredentials extends Error {
  constructor() {
    super("Невірний логін або пароль");
  }
}

export class AccountNotFound extends Error {
  constructor() {
    super("Акаунт з такою поштою не знайдено");
  }
}

export type UserRow = {
  id: number;
  name: string;
  email: string;
  password: string;
  role: string;
};

export async function findUserById(
  id: number,
): Promise<{ id: number; name: string; role: string } | null> {
  const result = await getPool().query<{ id: number; name: string; role: string }>(
    `select id, name, role
     from users
     where id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const result = await getPool().query<UserRow>(
    `select id, name, email, password, role
     from users
     where email = $1`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function updatePasswordByEmail(
  email: string,
  passwordHash: string,
): Promise<boolean> {
  const result = await getPool().query(
    `update users
     set password = $2
     where email = $1`,
    [email, passwordHash],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function insertUserWithProfile(account: NewAccount): Promise<{ id: number }> {
  const client = await getPool().connect();

  try {
    await client.query("begin");
    const user = await client.query<{ id: number }>(
      `insert into users (name, email, password, role)
       values ($1, $2, $3, $4)
       returning id`,
      [account.name, account.email, account.passwordHash, account.role],
    );
    const id = user.rows[0].id;

    await client.query(
      `insert into profiles (user_id, gender, age, height, weight)
       values ($1, $2, $3, $4, $5)`,
      [id, account.gender, account.age, account.height, account.weight],
    );
    await client.query(
      `insert into weight_records (user_id, date, weight)
       values ($1, $2, $3)`,
      [id, account.weighedOn, account.weight],
    );

    await client.query("commit");
    return { id };
  } catch (error) {
    await client.query("rollback");
    if (error instanceof pg.DatabaseError && error.code === "23505") {
      throw new EmailAlreadyRegistered();
    }
    throw error;
  } finally {
    client.release();
  }
}
