import { getPool } from "../../../db/connection.js";

export type CompletedWorkoutSession = {
  workoutId: number;
  day: number;
  type: string;
  programName: string;
  date: string;
};

/** Завершені заняття будь-якого користувача. День програми, не картка вправи. */
export async function listCompletedWorkoutSessions(
  from: string,
  to: string,
): Promise<CompletedWorkoutSession[]> {
  const result = await getPool().query<CompletedWorkoutSession>(
    `select w.id as "workoutId",
            w.day,
            w.type,
            p.name as "programName",
            to_char(s.date, 'YYYY-MM-DD') as date
     from training_sessions s
     join workouts w on w.id = s.workout_id
     join training_programs p on p.id = w.program_id
     where s.calories is not null
       and s.date between $1 and $2
     order by p.name, w.day, s.date`,
    [from, to],
  );
  return result.rows;
}

/** Завершені заняття клієнтів. Заняття адміністратора в середнє не входять. */
export async function countClientCompletedSessions(from: string, to: string): Promise<number> {
  const result = await getPool().query<{ completed: number }>(
    `select count(*)::int as completed
     from training_sessions s
     join users u on u.id = s.user_id
     where s.calories is not null
       and u.role = 'client'
       and s.date between $1 and $2`,
    [from, to],
  );
  return result.rows[0]?.completed ?? 0;
}

/** Усі клієнти, навіть без жодного заняття. */
export async function countClients(): Promise<number> {
  const result = await getPool().query<{ clients: number }>(
    `select count(*)::int as clients
     from users
     where role = 'client'`,
  );
  return result.rows[0]?.clients ?? 0;
}
