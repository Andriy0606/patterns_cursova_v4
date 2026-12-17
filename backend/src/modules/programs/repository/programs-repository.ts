import type { PoolClient } from "pg";
import { Exercise } from "../../../domain/Exercise.js";
import type { ExerciseAssignment } from "../../../domain/ExerciseAssignment.js";
import { Profile } from "../../../domain/Profile.js";
import { RepetitionAssignment } from "../../../domain/RepetitionAssignment.js";
import { TimedAssignment } from "../../../domain/TimedAssignment.js";
import { TrainingProgram } from "../../../domain/TrainingProgram.js";
import { Workout } from "../../../domain/Workout.js";
import { getPool } from "../../../db/connection.js";
import {
  deleteUserProgramSessions,
  insertPlannedSessions,
  type PlannedSessionInsert,
} from "../../sessions/repository/sessions-repository.js";

export type LibraryProgramRow = {
  id: number;
  name: string;
  group: string;
  image: string | null;
};

type ProgramRow = {
  id: number;
  name: string;
  individual: boolean;
  group: string;
};

type WorkoutRow = {
  id: number;
  day: number;
  type: string;
};

type ExerciseLinkRow = {
  day: number;
  repetitions: number | null;
  duration: number | null;
  load: number | null;
  exercise_id: number;
  exercise_name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
  weighted: boolean;
};

export async function listLibraryPrograms(): Promise<LibraryProgramRow[]> {
  const result = await getPool().query<LibraryProgramRow>(
    `select tp.id, tp.name, tp."group", tp.image
     from training_programs tp
     where tp.individual = false
     order by tp.id`,
  );
  return result.rows;
}

export async function findProgramById(id: number): Promise<TrainingProgram | null> {
  const pool = getPool();
  const programResult = await pool.query<ProgramRow>(
    `select id, name, individual, "group"
     from training_programs
     where id = $1`,
    [id],
  );
  const row = programResult.rows[0];
  if (!row) {
    return null;
  }

  const program = new TrainingProgram(row.id, row.name, row.individual, row.group);

  const workoutResult = await pool.query<WorkoutRow>(
    `select id, day, type
     from workouts
     where program_id = $1
     order by day`,
    [id],
  );

  for (const workout of workoutResult.rows) {
    program.addWorkout(workout.day, workout.type);
  }

  const exerciseResult = await pool.query<ExerciseLinkRow>(
    `select
       w.day,
       we.repetitions,
       we.duration,
       we.load,
       e.id as exercise_id,
       e.name as exercise_name,
       e.muscles,
       e.difficulty,
       e.equipment,
       e.image,
       e.weighted
     from workouts w
     join workout_exercises we on we.workout_id = w.id
     join exercises e on e.id = we.exercise_id
     where w.program_id = $1
     order by w.day, e.id`,
    [id],
  );

  for (const link of exerciseResult.rows) {
    const exercise = new Exercise(
      link.exercise_id,
      link.exercise_name,
      link.muscles,
      link.difficulty,
      link.equipment,
      link.image,
      link.weighted,
    );
    program.workoutOn(link.day)?.addExercise(assignmentFromLink(exercise, link));
  }

  return program;
}

/** Зберігає зібрану в domain програму (Composite) разом із новими вправами з id < 0 як «ще не в каталозі» не підтримуємо — вправи мають існувати. */
export async function insertLibraryProgram(
  program: TrainingProgram,
  image: string | null = null,
): Promise<number> {
  if (program.individual) {
    throw new Error("insertLibraryProgram expects individual = false");
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const programResult = await client.query<{ id: number }>(
      `insert into training_programs (name, individual, "group", image)
       values ($1, $2, $3, $4)
       returning id`,
      [program.name, false, program.group, image],
    );
    const programId = programResult.rows[0].id;

    for (const workout of program.workouts()) {
      const workoutResult = await client.query<{ id: number }>(
        `insert into workouts (program_id, day, type)
         values ($1, $2, $3)
         returning id`,
        [programId, workout.day, workout.type],
      );
      const workoutId = workoutResult.rows[0].id;

      for (const item of workout.exercises()) {
        await client.query(
          `insert into workout_exercises (workout_id, exercise_id, repetitions, duration, load)
           values ($1, $2, $3, $4, $5)`,
          [workoutId, item.exercise.id, ...assignmentColumns(item)],
        );
      }
    }

    await client.query("commit");
    return programId;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function findProgramImage(id: number): Promise<string | null> {
  const result = await getPool().query<{ image: string | null }>(
    `select image from training_programs where id = $1`,
    [id],
  );
  return result.rows[0]?.image ?? null;
}

export async function listScheduledWorkoutDays(programId: number): Promise<number[]> {
  const result = await getPool().query<{ day: number }>(
    `select distinct w.day
     from workouts w
     join training_sessions s on s.workout_id = w.id
     where w.program_id = $1
     order by w.day`,
    [programId],
  );
  return result.rows.map((row) => row.day);
}

/** Оновлює готову програму на місці. Дні з тим самим номером лишають свої заняття в календарі. */
export async function replaceLibraryProgram(
  id: number,
  program: TrainingProgram,
  image: string | null,
): Promise<number | null> {
  if (program.individual) {
    throw new Error("replaceLibraryProgram expects individual = false");
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");
    const updated = await client.query<{ id: number }>(
      `update training_programs
       set name = $2, "group" = $3, image = $4
       where id = $1 and individual = false
       returning id`,
      [id, program.name, program.group, image],
    );
    if (!updated.rows[0]) {
      await client.query("rollback");
      return null;
    }

    const existing = await client.query<{ id: number; day: number }>(
      `select id, day from workouts where program_id = $1`,
      [id],
    );
    const byDay = new Map(existing.rows.map((row) => [row.day, row.id]));
    const nextDays = new Set(program.workouts().map((workout) => workout.day));
    const removed = existing.rows.filter((row) => !nextDays.has(row.day)).map((row) => row.id);
    if (removed.length > 0) {
      await client.query(`delete from workouts where id = any($1::int[])`, [removed]);
    }

    for (const workout of program.workouts()) {
      const currentId = byDay.get(workout.day);
      if (currentId === undefined) {
        const inserted = await client.query<{ id: number }>(
          `insert into workouts (program_id, day, type)
           values ($1, $2, $3)
           returning id`,
          [id, workout.day, workout.type],
        );
        await writeWorkoutExercises(client, inserted.rows[0].id, workout.exercises());
        continue;
      }
      await client.query(`update workouts set type = $2 where id = $1`, [currentId, workout.type]);
      await client.query(`delete from workout_exercises where workout_id = $1`, [currentId]);
      await writeWorkoutExercises(client, currentId, workout.exercises());
    }

    await client.query("commit");
    return id;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function writeWorkoutExercises(
  client: PoolClient,
  workoutId: number,
  exercises: readonly ExerciseAssignment[],
): Promise<void> {
  for (const item of exercises) {
    await client.query(
      `insert into workout_exercises (workout_id, exercise_id, repetitions, duration, load)
       values ($1, $2, $3, $4, $5)`,
      [workoutId, item.exercise.id, ...assignmentColumns(item)],
    );
  }
}

export async function insertExercise(exercise: {
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image?: string | null;
  weighted: boolean;
}): Promise<Exercise> {
  const result = await getPool().query<CatalogExerciseRow>(
    `insert into exercises (name, muscles, difficulty, equipment, image, weighted)
     values ($1, $2, $3, $4, $5, $6)
     returning id, name, muscles, difficulty, equipment, image, weighted`,
    [
      exercise.name,
      exercise.muscles,
      exercise.difficulty,
      exercise.equipment,
      exercise.image ?? null,
      exercise.weighted,
    ],
  );
  return exerciseFromRow(result.rows[0]);
}

export async function updateExercise(exercise: {
  id: number;
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
  weighted: boolean;
}): Promise<Exercise | null> {
  const result = await getPool().query<CatalogExerciseRow>(
    `update exercises
     set name = $2,
         muscles = $3,
         difficulty = $4,
         equipment = $5,
         image = $6,
         weighted = $7
     where id = $1
     returning id, name, muscles, difficulty, equipment, image, weighted`,
    [
      exercise.id,
      exercise.name,
      exercise.muscles,
      exercise.difficulty,
      exercise.equipment,
      exercise.image,
      exercise.weighted,
    ],
  );
  const row = result.rows[0];
  return row ? exerciseFromRow(row) : null;
}

function exerciseFromRow(row: CatalogExerciseRow): Exercise {
  return new Exercise(
    row.id,
    row.name,
    row.muscles,
    row.difficulty,
    row.equipment,
    row.image,
    row.weighted,
  );
}

export type CatalogExerciseRow = {
  id: number;
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
  weighted: boolean;
};

export async function findProfileByUserId(userId: number): Promise<Profile | null> {
  const result = await getPool().query<{
    gender: string;
    age: number;
    weight: number;
    height: number;
  }>(
    `select gender, age, weight, height
     from profiles
     where user_id = $1`,
    [userId],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return new Profile(row.gender, row.age, row.weight, row.height);
}

export async function listExercises(): Promise<CatalogExerciseRow[]> {
  const result = await getPool().query<CatalogExerciseRow>(
    `select id, name, muscles, difficulty, equipment, image, weighted
     from exercises
     order by name`,
  );
  return result.rows;
}

export async function findExercisesByIds(ids: number[]): Promise<Exercise[]> {
  if (ids.length === 0) {
    return [];
  }
  const result = await getPool().query<CatalogExerciseRow>(
    `select id, name, muscles, difficulty, equipment, image, weighted
     from exercises
     where id = any($1::int[])`,
    [ids],
  );
  return result.rows.map((row) => exerciseFromRow(row));
}

export async function findWorkoutById(workoutId: number): Promise<Workout | null> {
  const workoutResult = await getPool().query<{ day: number; type: string }>(
    `select day, type
     from workouts
     where id = $1`,
    [workoutId],
  );
  const workoutRow = workoutResult.rows[0];
  if (!workoutRow) {
    return null;
  }

  const workout = new Workout(workoutRow.day, workoutRow.type);
  const exerciseResult = await getPool().query<ExerciseLinkRow>(
    `select
       w.day,
       we.repetitions,
       we.duration,
       we.load,
       e.id as exercise_id,
       e.name as exercise_name,
       e.muscles,
       e.difficulty,
       e.equipment,
       e.image,
       e.weighted
     from workouts w
     join workout_exercises we on we.workout_id = w.id
     join exercises e on e.id = we.exercise_id
     where w.id = $1
     order by e.id`,
    [workoutId],
  );
  for (const link of exerciseResult.rows) {
    workout.addExercise(
      assignmentFromLink(
        new Exercise(
          link.exercise_id,
          link.exercise_name,
          link.muscles,
          link.difficulty,
          link.equipment,
          link.image,
          link.weighted,
        ),
        link,
      ),
    );
  }
  return workout;
}

export async function listWorkoutIds(
  programId: number,
): Promise<{ id: number; day: number }[]> {
  const result = await getPool().query<{ id: number; day: number }>(
    `select id, day
     from workouts
     where program_id = $1
     order by day`,
    [programId],
  );
  return result.rows;
}

export async function linkUserProgram(
  userId: number,
  programId: number,
  sessions: PlannedSessionInsert[],
): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query(
      `insert into user_programs (user_id, program_id)
       values ($1, $2)`,
      [userId, programId],
    );
    await insertPlannedSessions(client, userId, sessions);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function userHasProgram(userId: number, programId: number): Promise<boolean> {
  const result = await getPool().query(
    `select 1
     from user_programs
     where user_id = $1 and program_id = $2`,
    [userId, programId],
  );
  return result.rowCount !== null && result.rowCount > 0;
}

export type UserProgramRow = LibraryProgramRow & {
  individual: boolean;
};

export async function listUserPrograms(userId: number): Promise<UserProgramRow[]> {
  const result = await getPool().query<UserProgramRow>(
    `select tp.id, tp.name, tp."group", tp.image, tp.individual
     from user_programs up
     join training_programs tp on tp.id = up.program_id
     where up.user_id = $1
     order by tp.id`,
    [userId],
  );
  return result.rows;
}

export async function unlinkUserProgram(userId: number, programId: number): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await deleteUserProgramSessions(client, userId, programId);
    await client.query(
      `delete from user_programs up
       using training_programs tp
       where up.program_id = tp.id
         and up.user_id = $1
         and up.program_id = $2
         and tp.individual = false`,
      [userId, programId],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteIndividualProgram(programId: number): Promise<void> {
  await getPool().query(
    `delete from training_programs
     where id = $1 and individual = true`,
    [programId],
  );
}

/** Зберігає програму з individual = true і прив'язує її до користувача. */
export async function insertIndividualProgram(
  userId: number,
  program: TrainingProgram,
  datesByDay: ReadonlyMap<number, readonly string[]>,
): Promise<number> {
  if (!program.individual) {
    throw new Error("insertIndividualProgram expects individual = true");
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const programResult = await client.query<{ id: number }>(
      `insert into training_programs (name, individual, "group")
       values ($1, true, $2)
       returning id`,
      [program.name, program.group],
    );
    const programId = programResult.rows[0].id;

    for (const workout of program.workouts()) {
      const workoutResult = await client.query<{ id: number }>(
        `insert into workouts (program_id, day, type)
         values ($1, $2, $3)
         returning id`,
        [programId, workout.day, workout.type],
      );
      const workoutId = workoutResult.rows[0].id;
      const dates = datesByDay.get(workout.day);
      if (!dates || dates.length === 0) {
        throw new Error(`session dates are missing for day ${workout.day}`);
      }

      for (const item of workout.exercises()) {
        await client.query(
          `insert into workout_exercises (workout_id, exercise_id, repetitions, duration, load)
           values ($1, $2, $3, $4, $5)`,
          [workoutId, item.exercise.id, ...assignmentColumns(item)],
        );
      }

      await insertPlannedSessions(
        client,
        userId,
        dates.map((date) => ({ workoutId, date })),
      );
    }

    await client.query(
      `insert into user_programs (user_id, program_id)
       values ($1, $2)`,
      [userId, programId],
    );

    await client.query("commit");
    return programId;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

function assignmentFromLink(exercise: Exercise, link: ExerciseLinkRow): ExerciseAssignment {
  if (link.repetitions !== null && link.duration === null) {
    return new RepetitionAssignment(exercise, link.repetitions, link.load);
  }
  if (link.duration !== null && link.repetitions === null && link.load === null) {
    return new TimedAssignment(exercise, link.duration);
  }
  throw new Error("workout exercise link must be repetitions or duration");
}

function assignmentColumns(assignment: ExerciseAssignment): [number | null, number | null, number | null] {
  if (assignment instanceof RepetitionAssignment) {
    return [assignment.repetitions, null, assignment.load];
  }
  if (assignment instanceof TimedAssignment) {
    return [null, assignment.duration, null];
  }
  throw new Error("workout exercise link must be repetitions or duration");
}

export async function countLibraryPrograms(): Promise<number> {
  const result = await getPool().query<{ count: string }>(
    `select count(*)::text as count
     from training_programs
     where individual = false`,
  );
  return Number(result.rows[0]?.count ?? 0);
}
