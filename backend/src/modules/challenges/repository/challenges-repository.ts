import type { PoolClient } from "pg";
import { Challenge } from "../../../domain/Challenge.js";
import { ChallengeProgress } from "../../../domain/ChallengeProgress.js";
import { calendarDate } from "../../../domain/TrainingSession.js";
import { getPool } from "../../../db/connection.js";

type ChallengeProgressRow = {
  id: number;
  name: string;
  goal: number;
  start: string;
  end: string;
  progress: number;
};

/** Усі челенджі. Якщо в користувача ще немає рядка, прогрес нуль. */
export async function listUserChallengeProgress(userId: number): Promise<ChallengeProgress[]> {
  const result = await getPool().query<ChallengeProgressRow>(
    `select c.id,
            c.name,
            c.goal,
            to_char(c.start, 'YYYY-MM-DD') as start,
            to_char(c."end", 'YYYY-MM-DD') as "end",
            coalesce(cp.progress, 0) as progress
     from challenges c
     left join challenge_progress cp
       on cp.challenge_id = c.id
      and cp.user_id = $1
     order by c.id`,
    [userId],
  );

  return result.rows.map(
    (row) =>
      new ChallengeProgress(
        row.progress,
        new Challenge(row.id, row.name, row.goal, calendarDate(row.start), calendarDate(row.end)),
      ),
  );
}

export type ChallengeSnapshot = {
  name: string;
  goal: number;
  progress: number;
  start: string;
  end: string;
};

/** Прогрес, який уже зрушив з нуля. Картка завершеного дня показує його в межах челенджу. */
export async function listChallengeSnapshots(userId: number): Promise<ChallengeSnapshot[]> {
  const result = await getPool().query<ChallengeSnapshot>(
    `select c.name,
            c.goal,
            to_char(c.start, 'YYYY-MM-DD') as start,
            to_char(c."end", 'YYYY-MM-DD') as "end",
            cp.progress
     from challenge_progress cp
     join challenges c on c.id = cp.challenge_id
     where cp.user_id = $1
       and cp.progress > 0
     order by c.id`,
    [userId],
  );
  return result.rows;
}

export type ChallengeCatalogRow = {
  id: number;
  name: string;
  goal: number;
  start: string;
  end: string;
};

export async function listChallenges(): Promise<ChallengeCatalogRow[]> {
  const result = await getPool().query<ChallengeCatalogRow>(
    `select id,
            name,
            goal,
            to_char(start, 'YYYY-MM-DD') as start,
            to_char("end", 'YYYY-MM-DD') as "end"
     from challenges
     order by id`,
  );
  return result.rows;
}

/** Новий челендж і вже завершені заняття клієнтів у його датах, не більше за ціль. */
export async function insertChallenge(draft: {
  name: string;
  goal: number;
  start: string;
  end: string;
}): Promise<Challenge> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const inserted = await client.query<ChallengeCatalogRow>(
      `insert into challenges (name, goal, start, "end")
       values ($1, $2, $3, $4)
       returning id,
                 name,
                 goal,
                 to_char(start, 'YYYY-MM-DD') as start,
                 to_char("end", 'YYYY-MM-DD') as "end"`,
      [draft.name, draft.goal, draft.start, draft.end],
    );
    const row = inserted.rows[0];
    const challenge = new Challenge(
      row.id,
      row.name,
      row.goal,
      calendarDate(row.start),
      calendarDate(row.end),
    );
    await backfillProgress(client, challenge.id, challenge.goal, draft.start, draft.end);
    await client.query("commit");
    return challenge;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/** Оновлення полів і перерахунок прогресу клієнтів за новим періодом і ціллю. */
export async function updateChallenge(
  id: number,
  draft: {
    name: string;
    goal: number;
    start: string;
    end: string;
  },
): Promise<Challenge | null> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const updated = await client.query<ChallengeCatalogRow>(
      `update challenges
       set name = $2,
           goal = $3,
           start = $4,
           "end" = $5
       where id = $1
       returning id,
                 name,
                 goal,
                 to_char(start, 'YYYY-MM-DD') as start,
                 to_char("end", 'YYYY-MM-DD') as "end"`,
      [id, draft.name, draft.goal, draft.start, draft.end],
    );
    const row = updated.rows[0];
    if (!row) {
      await client.query("rollback");
      return null;
    }
    const challenge = new Challenge(
      row.id,
      row.name,
      row.goal,
      calendarDate(row.start),
      calendarDate(row.end),
    );
    await client.query(`delete from challenge_progress where challenge_id = $1`, [challenge.id]);
    await backfillProgress(client, challenge.id, challenge.goal, draft.start, draft.end);
    await client.query("commit");
    return challenge;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteChallenge(id: number): Promise<boolean> {
  const result = await getPool().query(`delete from challenges where id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}

async function backfillProgress(
  client: PoolClient,
  challengeId: number,
  goal: number,
  start: string,
  end: string,
): Promise<void> {
  await client.query(
    `insert into challenge_progress (user_id, challenge_id, progress)
     select u.id, $1, least(count(s.id)::int, $2::int)
     from users u
     join training_sessions s on s.user_id = u.id
     where u.role = 'client'
       and s.calories is not null
       and s.date between $3::date and $4::date
     group by u.id
     having count(s.id) > 0`,
    [challengeId, goal, start, end],
  );
}

export async function saveChallengeProgress(
  userId: number,
  progress: ChallengeProgress,
): Promise<void> {
  await getPool().query(
    `insert into challenge_progress (user_id, challenge_id, progress)
     values ($1, $2, $3)
     on conflict (user_id, challenge_id)
     do update set progress = excluded.progress`,
    [userId, progress.challenge.id, progress.progress],
  );
}
