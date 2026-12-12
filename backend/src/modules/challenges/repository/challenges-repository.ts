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
