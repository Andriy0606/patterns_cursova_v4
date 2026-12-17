import { getPool } from "../../../db/connection.js";

export type FriendUserRow = {
  id: number;
  name: string;
};

export type UserAccountRow = {
  id: number;
  name: string;
  email: string;
  password: string;
  role: string;
};

export async function listClientUsers(exceptUserId: number, query: string): Promise<FriendUserRow[]> {
  const trimmed = query.trim();
  if (trimmed === "") {
    const result = await getPool().query<FriendUserRow>(
      `select id, name
       from users
       where role = 'client'
         and id <> $1
       order by name, id`,
      [exceptUserId],
    );
    return result.rows;
  }
  const result = await getPool().query<FriendUserRow>(
    `select id, name
     from users
     where role = 'client'
       and id <> $1
       and name ilike $2
     order by name, id`,
    [exceptUserId, `%${trimmed}%`],
  );
  return result.rows;
}

export async function listFriends(userId: number): Promise<FriendUserRow[]> {
  const result = await getPool().query<FriendUserRow>(
    `select u.id, u.name
     from friends f
     join users u on u.id = f.friend_id
     where f.user_id = $1
       and u.role = 'client'
     order by u.name, u.id`,
    [userId],
  );
  return result.rows;
}

export async function findClientById(id: number): Promise<UserAccountRow | null> {
  const result = await getPool().query<UserAccountRow>(
    `select id, name, email, password, role
     from users
     where id = $1
       and role = 'client'`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function areFriends(userId: number, friendId: number): Promise<boolean> {
  const result = await getPool().query<{ exists: boolean }>(
    `select exists(
       select 1 from friends where user_id = $1 and friend_id = $2
     ) as exists`,
    [userId, friendId],
  );
  return result.rows[0]?.exists ?? false;
}

/** Два рядки: A→B і B→A. */
export async function insertFriendship(userId: number, friendId: number): Promise<void> {
  await getPool().query(
    `insert into friends (user_id, friend_id)
     values ($1, $2), ($2, $1)
     on conflict do nothing`,
    [userId, friendId],
  );
}

export async function deleteFriendship(userId: number, friendId: number): Promise<boolean> {
  const result = await getPool().query(
    `delete from friends
     where (user_id = $1 and friend_id = $2)
        or (user_id = $2 and friend_id = $1)`,
    [userId, friendId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function countCompletedSessions(
  userId: number,
  from: string,
  to: string,
): Promise<number> {
  const result = await getPool().query<{ completed: number }>(
    `select count(*)::int as completed
     from training_sessions
     where user_id = $1
       and calories is not null
       and date between $2::date and $3::date`,
    [userId, from, to],
  );
  return result.rows[0]?.completed ?? 0;
}

export async function listRatingAccounts(userId: number): Promise<UserAccountRow[]> {
  const result = await getPool().query<UserAccountRow>(
    `select id, name, email, password, role
     from users
     where id = $1
        or id in (
          select friend_id from friends where user_id = $1
        )
     order by id`,
    [userId],
  );
  return result.rows;
}
