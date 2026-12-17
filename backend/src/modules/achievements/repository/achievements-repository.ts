import type { PoolClient } from "pg";
import { Achievement } from "../../../domain/Achievement.js";
import { calendarDay } from "../../../domain/TrainingSession.js";
import { getPool } from "../../../db/connection.js";

export type AwardedAchievement = {
  name: string;
  awarded: string;
};

type OpenAchievementRow = {
  id: number;
  name: string;
  rule: number;
};

type AwardedRow = {
  name: string;
  awarded: string;
};

async function countCompletedSessions(userId: number): Promise<number> {
  const result = await getPool().query<{ completed: number }>(
    `select count(*)::int as completed
     from training_sessions
     where user_id = $1
       and calories is not null`,
    [userId],
  );
  return result.rows[0]?.completed ?? 0;
}

/** Досягнення, які цьому користувачу ще не вручені. */
export async function listOpenAchievements(userId: number): Promise<Achievement[]> {
  const completedBefore = await countCompletedSessions(userId);
  const result = await getPool().query<OpenAchievementRow>(
    `select a.id, a.name, a.rule
     from achievements a
     where not exists (
       select 1
       from user_achievements ua
       where ua.achievement_id = a.id
         and ua.user_id = $1
     )
     order by a.id`,
    [userId],
  );

  return result.rows.map(
    (row) => new Achievement(row.id, row.name, row.rule, completedBefore, null),
  );
}

export async function saveAward(userId: number, achievement: Achievement): Promise<void> {
  if (achievement.awarded === null) {
    return;
  }
  await getPool().query(
    `insert into user_achievements (user_id, achievement_id, awarded)
     values ($1, $2, $3)
     on conflict (user_id, achievement_id) do nothing`,
    [userId, achievement.id, calendarDay(achievement.awarded)],
  );
}

export async function listAwardedAchievements(userId: number): Promise<AwardedAchievement[]> {
  const result = await getPool().query<AwardedRow>(
    `select a.name,
            to_char(ua.awarded, 'YYYY-MM-DD') as awarded
     from user_achievements ua
     join achievements a on a.id = ua.achievement_id
     where ua.user_id = $1
     order by ua.awarded, a.id`,
    [userId],
  );
  return result.rows.map((row) => ({
    name: row.name,
    awarded: row.awarded,
  }));
}

export type AchievementCatalogRow = {
  id: number;
  name: string;
  rule: number;
};

export type MyAchievementRow = {
  id: number;
  name: string;
  rule: number;
  awarded: string | null;
  progress: number;
};

export async function listAchievements(): Promise<AchievementCatalogRow[]> {
  const result = await getPool().query<AchievementCatalogRow>(
    `select id, name, rule
     from achievements
     order by id`,
  );
  return result.rows;
}

/** Усі досягнення каталогу; progress — завершені заняття, не більше за rule. */
export async function listMyAchievements(userId: number): Promise<MyAchievementRow[]> {
  const result = await getPool().query<MyAchievementRow>(
    `select a.id,
            a.name,
            a.rule,
            to_char(ua.awarded, 'YYYY-MM-DD') as awarded,
            least(
              (
                select count(*)::int
                from training_sessions s
                where s.user_id = $1
                  and s.calories is not null
              ),
              a.rule
            ) as progress
     from achievements a
     left join user_achievements ua
       on ua.achievement_id = a.id
      and ua.user_id = $1
     order by
       case when ua.awarded is null then 1 else 0 end,
       ua.awarded desc nulls last,
       a.id`,
    [userId],
  );
  return result.rows;
}

/** Нове досягнення і одразу вручення клієнтам, у яких уже достатньо завершених занять. */
export async function insertAchievement(draft: {
  name: string;
  rule: number;
}): Promise<AchievementCatalogRow> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const inserted = await client.query<AchievementCatalogRow>(
      `insert into achievements (name, rule)
       values ($1, $2)
       returning id, name, rule`,
      [draft.name, draft.rule],
    );
    const row = inserted.rows[0];
    await backfillAwards(client, row.id, row.rule);
    await client.query("commit");
    return row;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateAchievement(
  id: number,
  draft: { name: string; rule: number },
): Promise<AchievementCatalogRow | null> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const updated = await client.query<AchievementCatalogRow>(
      `update achievements
       set name = $2,
           rule = $3
       where id = $1
       returning id, name, rule`,
      [id, draft.name, draft.rule],
    );
    const row = updated.rows[0];
    if (!row) {
      await client.query("rollback");
      return null;
    }
    await client.query(`delete from user_achievements where achievement_id = $1`, [row.id]);
    await backfillAwards(client, row.id, row.rule);
    await client.query("commit");
    return row;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteAchievement(id: number): Promise<boolean> {
  const result = await getPool().query(`delete from achievements where id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}

/** Дата вручення — день N-го завершеного заняття клієнта. */
async function backfillAwards(client: PoolClient, achievementId: number, rule: number): Promise<void> {
  await client.query(
    `insert into user_achievements (user_id, achievement_id, awarded)
     select ranked.user_id, $1, ranked.date
     from (
       select s.user_id,
              s.date,
              row_number() over (partition by s.user_id order by s.date, s.id) as n
       from training_sessions s
       join users u on u.id = s.user_id
       where u.role = 'client'
         and s.calories is not null
     ) ranked
     where ranked.n = $2`,
    [achievementId, rule],
  );
}
