import type { PoolClient } from "pg";
import {
  calendarDate,
  calendarDay,
  sessionPhase,
  TrainingSession,
  type SessionPhase,
} from "../../../domain/TrainingSession.js";
import { getPool } from "../../../db/connection.js";

export type StoredSession = {
  id: number;
  userId: number;
  workoutId: number;
  session: TrainingSession;
};

type SessionRow = {
  id: number;
  user_id: number;
  workout_id: number;
  date: string;
  calories: number | null;
  started: boolean;
};

function readRow(row: SessionRow, today: Date): StoredSession {
  return {
    id: row.id,
    userId: row.user_id,
    workoutId: row.workout_id,
    session: TrainingSession.restore(calendarDate(row.date), row.calories, row.started, today),
  };
}

const sessionSelect = `select id, user_id, workout_id, to_char(date, 'YYYY-MM-DD') as date, calories, started
  from training_sessions`;

export type PlannedSessionInsert = {
  workoutId: number;
  date: string;
};

export async function insertPlannedSessions(
  client: PoolClient,
  userId: number,
  sessions: PlannedSessionInsert[],
): Promise<void> {
  for (const session of sessions) {
    await client.query(
      `insert into training_sessions (user_id, workout_id, date)
       values ($1, $2, $3)`,
      [userId, session.workoutId, session.date],
    );
  }
}

export async function deleteUserProgramSessions(
  client: PoolClient,
  userId: number,
  programId: number,
): Promise<void> {
  await client.query(
    `delete from training_sessions ts
     using workouts w
     where ts.workout_id = w.id
       and ts.user_id = $1
       and w.program_id = $2`,
    [userId, programId],
  );
}

export type SessionLoadView = {
  exerciseId: number;
  name: string;
  repetitions: number;
  load: number | null;
};

export type UserSessionView = {
  id: number;
  date: string;
  day: number;
  programId: number;
  programName: string;
  state: SessionPhase;
  calories: number | null;
  loads: SessionLoadView[];
  awards: { name: string }[];
  challenges: { name: string; progress: number; goal: number }[];
  bodyWeight: number | null;
};

type UserSessionRow = {
  id: number;
  date: string;
  day: number;
  program_id: number;
  program_name: string;
  workout_id: number;
  calories: number | null;
  started: boolean;
};

export async function listUserSessions(userId: number, today = new Date()): Promise<UserSessionView[]> {
  const result = await getPool().query<UserSessionRow>(
    `select ts.id,
            to_char(ts.date, 'YYYY-MM-DD') as date,
            w.day,
            tp.id as program_id,
            tp.name as program_name,
            ts.workout_id,
            ts.calories,
            ts.started
     from training_sessions ts
     join workouts w on w.id = ts.workout_id
     join training_programs tp on tp.id = w.program_id
     join user_programs up on up.program_id = tp.id and up.user_id = ts.user_id
     where ts.user_id = $1
     order by ts.date, w.day, ts.id`,
    [userId],
  );

  const loads = await listUserSessionLoads(userId);
  return result.rows.map((row) => ({
    id: row.id,
    date: row.date,
    day: row.day,
    programId: row.program_id,
    programName: row.program_name,
    calories: row.calories,
    state: sessionPhase(
      TrainingSession.restore(calendarDate(row.date), row.calories, row.started, today),
      today,
    ),
    loads: loads.get(row.id) ?? [],
    awards: [],
    challenges: [],
    bodyWeight: null,
  }));
}

export async function insertPlannedSession(
  userId: number,
  workoutId: number,
  day: string,
): Promise<number> {
  const result = await getPool().query<{ id: number }>(
    `insert into training_sessions (user_id, workout_id, date)
     values ($1, $2, $3)
     returning id`,
    [userId, workoutId, day],
  );
  return result.rows[0].id;
}

export async function findSessionById(id: number, today = new Date()): Promise<StoredSession | null> {
  const result = await getPool().query<SessionRow>(
    `${sessionSelect} where id = $1`,
    [id],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return readRow(row, today);
}

export async function saveSession(id: number, session: TrainingSession): Promise<void> {
  await getPool().query(
    `update training_sessions
     set date = $2, calories = $3, started = $4
     where id = $1`,
    [id, calendarDay(session.date), session.storedCalories(), session.hasStarted()],
  );
}

/** Слід start(). Пишеться лише поки заняття ще не почате і калорій немає. */
export async function saveSessionStart(userId: number, id: number): Promise<boolean> {
  const result = await getPool().query(
    `update training_sessions
     set started = true
     where id = $1
       and user_id = $2
       and started = false
       and calories is null`,
    [id, userId],
  );
  return (result.rowCount ?? 0) === 1;
}

export async function saveSessionFinish(
  userId: number,
  id: number,
  calories: number,
): Promise<boolean> {
  const result = await getPool().query(
    `update training_sessions
     set calories = $3
     where id = $1
       and user_id = $2
       and started = true
       and calories is null`,
    [id, userId, calories],
  );
  return (result.rowCount ?? 0) === 1;
}

export async function findUserSession(
  userId: number,
  sessionId: number,
  today = new Date(),
): Promise<(UserSessionView & { session: TrainingSession; workoutId: number }) | null> {
  const result = await getPool().query<UserSessionRow>(
    `select ts.id,
            to_char(ts.date, 'YYYY-MM-DD') as date,
            w.day,
            tp.id as program_id,
            tp.name as program_name,
            ts.workout_id,
            ts.calories,
            ts.started
     from training_sessions ts
     join workouts w on w.id = ts.workout_id
     join training_programs tp on tp.id = w.program_id
     join user_programs up on up.program_id = tp.id and up.user_id = ts.user_id
     where ts.user_id = $1 and ts.id = $2`,
    [userId, sessionId],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  const session = TrainingSession.restore(
    calendarDate(row.date),
    row.calories,
    row.started,
    today,
  );
  return {
    id: row.id,
    date: row.date,
    day: row.day,
    programId: row.program_id,
    programName: row.program_name,
    calories: row.calories,
    state: sessionPhase(session, today),
    loads: [],
    awards: [],
    challenges: [],
    bodyWeight: null,
    workoutId: row.workout_id,
    session,
  };
}

type SessionLoadRow = {
  session_id: number;
  exercise_id: number;
  name: string;
  repetitions: number;
  load: number | null;
};

const sessionLoadSelect = `select ts.id as session_id,
            e.id as exercise_id,
            e.name,
            we.repetitions,
            se.load
     from training_sessions ts
     join workout_exercises we on we.workout_id = ts.workout_id
     join exercises e on e.id = we.exercise_id
     left join session_exercises se on se.session_id = ts.id and se.exercise_id = e.id
     where ts.user_id = $1
       and e.weighted = true
       and we.repetitions is not null
       and we.duration is null`;

function readLoad(row: SessionLoadRow): SessionLoadView {
  return {
    exerciseId: row.exercise_id,
    name: row.name,
    repetitions: row.repetitions,
    load: row.load,
  };
}

async function listUserSessionLoads(userId: number): Promise<Map<number, SessionLoadView[]>> {
  const result = await getPool().query<SessionLoadRow>(
    `${sessionLoadSelect} order by e.id`,
    [userId],
  );
  const grouped = new Map<number, SessionLoadView[]>();
  for (const row of result.rows) {
    const items = grouped.get(row.session_id) ?? [];
    items.push(readLoad(row));
    grouped.set(row.session_id, items);
  }
  return grouped;
}

/** Вправи зі снарядом цього дня і кілограми, які record() уже зберіг. */
export async function listSessionLoads(userId: number, sessionId: number): Promise<SessionLoadView[]> {
  const result = await getPool().query<SessionLoadRow>(
    `${sessionLoadSelect} and ts.id = $2 order by e.id`,
    [userId, sessionId],
  );
  return result.rows.map(readLoad);
}

/** Повтори копіюються з плану. Пишеться, лише поки заняття йде. */
export async function saveSessionLoad(
  userId: number,
  sessionId: number,
  exerciseId: number,
  repetitions: number,
  load: number,
): Promise<boolean> {
  const result = await getPool().query(
    `insert into session_exercises (session_id, exercise_id, repetitions, duration, load)
     select $1, $2, $3, null, $4
     where exists (
       select 1
       from training_sessions
       where id = $1
         and user_id = $5
         and started = true
         and calories is null
     )
     on conflict (session_id, exercise_id)
     do update set repetitions = excluded.repetitions,
                   duration = excluded.duration,
                   load = excluded.load`,
    [sessionId, exerciseId, repetitions, load, userId],
  );
  return (result.rowCount ?? 0) === 1;
}
