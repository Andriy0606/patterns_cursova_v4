import { Exercise } from "../../../domain/Exercise.js";
import { TrainingProgram } from "../../../domain/TrainingProgram.js";
import { getPool } from "../../../db/connection.js";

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
  repetitions: number;
  exercise_id: number;
  exercise_name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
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
       e.id as exercise_id,
       e.name as exercise_name,
       e.muscles,
       e.difficulty,
       e.equipment,
       e.image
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
    );
    program.workoutOn(link.day)?.addExercise(exercise, link.repetitions);
  }

  return program;
}

/** Зберігає зібрану в domain програму (Composite) разом із новими вправами з id < 0 як «ще не в каталозі» не підтримуємо — вправи мають існувати. */
export async function insertLibraryProgram(program: TrainingProgram): Promise<number> {
  if (program.individual) {
    throw new Error("insertLibraryProgram expects individual = false");
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const programResult = await client.query<{ id: number }>(
      `insert into training_programs (name, individual, "group")
       values ($1, $2, $3)
       returning id`,
      [program.name, false, program.group],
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
          `insert into workout_exercises (workout_id, exercise_id, repetitions)
           values ($1, $2, $3)`,
          [workoutId, item.exercise.id, item.repetitions],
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

export async function insertExercise(exercise: {
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
}): Promise<Exercise> {
  const result = await getPool().query<{
    id: number;
    name: string;
    muscles: string[];
    difficulty: string;
    equipment: string[];
  }>(
    `insert into exercises (name, muscles, difficulty, equipment)
     values ($1, $2, $3, $4)
     returning id, name, muscles, difficulty, equipment`,
    [exercise.name, exercise.muscles, exercise.difficulty, exercise.equipment],
  );
  const row = result.rows[0];
  return new Exercise(row.id, row.name, row.muscles, row.difficulty, row.equipment, null);
}

export async function countLibraryPrograms(): Promise<number> {
  const result = await getPool().query<{ count: string }>(
    `select count(*)::text as count
     from training_programs
     where individual = false`,
  );
  return Number(result.rows[0]?.count ?? 0);
}
