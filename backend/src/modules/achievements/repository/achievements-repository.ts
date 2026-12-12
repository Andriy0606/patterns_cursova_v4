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
