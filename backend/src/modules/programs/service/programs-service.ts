import { Exercise } from "../../../domain/Exercise.js";
import type { ExerciseAssignment } from "../../../domain/ExerciseAssignment.js";
import { IndividualProgramBuilder } from "../../../domain/IndividualProgramBuilder.js";
import { RepetitionAssignment } from "../../../domain/RepetitionAssignment.js";
import { TimedAssignment } from "../../../domain/TimedAssignment.js";
import { TrainingProgram } from "../../../domain/TrainingProgram.js";
import { datesForWeekday } from "../../sessions/dates-for-weekday.js";
import type { ExerciseBody, IndividualProgramBody, LibraryProgramBody, SelectProgramBody } from "../schema/programs-schema.js";
import {
  findExercisesByIds,
  findProfileByUserId,
  findProgramById,
  findProgramImage,
  insertExercise,
  insertIndividualProgram,
  insertLibraryProgram,
  deleteIndividualProgram,
  linkUserProgram,
  listExercises,
  listLibraryPrograms,
  listScheduledWorkoutDays,
  listUserPrograms,
  listWorkoutIds,
  replaceLibraryProgram,
  unlinkUserProgram,
  updateExercise,
  userHasProgram,
} from "../repository/programs-repository.js";
import type {
  CatalogExerciseRow,
  LibraryProgramRow,
  UserProgramRow,
} from "../repository/programs-repository.js";

const PROGRAM_GROUPS = ["Груди", "Руки", "Ноги", "Прес", "Спина", "Фул баді", "Кардіо", "Йога"] as const;
const WORKOUT_TYPES = ["strength", "cardio", "yoga"] as const;

function assignmentFor(
  exercise: Exercise,
  item: { repetitions: number | null; duration: number | null; load: number | null },
): ExerciseAssignment {
  if (item.duration !== null && item.repetitions === null) {
    return new TimedAssignment(exercise, item.duration);
  }
  if (item.repetitions !== null && item.duration === null) {
    return new RepetitionAssignment(exercise, item.repetitions, item.load);
  }
  throw new IndividualProgramRejected("Вкажи або кількість повторів, або тривалість у секундах");
}

export class ProfileNotFound extends Error {
  constructor() {
    super("Профіль не знайдено");
  }
}

export class IndividualProgramRejected extends Error {}

export class LibraryProgramNotFound extends Error {
  constructor() {
    super("Програму не знайдено");
  }
}

export class ProgramAlreadyChosen extends Error {
  constructor() {
    super("Ця програма вже у твоїх");
  }
}

export class ProgramNotOnAccount extends Error {
  constructor() {
    super("Програму не знайдено");
  }
}

export class ScheduleRejected extends Error {}

export class LibraryProgramRejected extends Error {}

export class ExerciseRejected extends Error {}

export class ExerciseNotFound extends Error {
  constructor() {
    super("Вправу не знайдено");
  }
}

function checkedExercise(id: number, draft: ExerciseBody): Exercise {
  const name = draft.name.trim();
  const muscles = draft.muscles.map((item) => item.trim()).filter((item) => item !== "");
  const difficulty = draft.difficulty.trim();
  const equipment = draft.equipment.map((item) => item.trim()).filter((item) => item !== "");
  const image = draft.image?.trim() ? draft.image.trim() : null;
  if (name === "") {
    throw new ExerciseRejected("Вкажи назву");
  }
  if (muscles.length < 1) {
    throw new ExerciseRejected("Вкажи хоча б одну групу мʼязів");
  }
  if (difficulty === "") {
    throw new ExerciseRejected("Вкажи складність");
  }
  return new Exercise(id, name, muscles, difficulty, equipment, image, draft.weighted);
}

function exerciseRow(exercise: Exercise): CatalogExerciseRow {
  return {
    id: exercise.id,
    name: exercise.name,
    muscles: exercise.muscles,
    difficulty: exercise.difficulty,
    equipment: exercise.equipment,
    image: exercise.image,
    weighted: exercise.weighted,
  };
}

export async function addCatalogExercise(draft: ExerciseBody): Promise<CatalogExerciseRow> {
  const exercise = checkedExercise(0, draft);
  const saved = await insertExercise({
    name: exercise.name,
    muscles: exercise.muscles,
    difficulty: exercise.difficulty,
    equipment: exercise.equipment,
    image: exercise.image,
    weighted: exercise.weighted,
  });
  return exerciseRow(saved);
}

export async function changeCatalogExercise(
  id: number,
  draft: ExerciseBody,
): Promise<CatalogExerciseRow> {
  const exercise = checkedExercise(id, draft);
  const saved = await updateExercise({
    id: exercise.id,
    name: exercise.name,
    muscles: exercise.muscles,
    difficulty: exercise.difficulty,
    equipment: exercise.equipment,
    image: exercise.image,
    weighted: exercise.weighted,
  });
  if (!saved) {
    throw new ExerciseNotFound();
  }
  return exerciseRow(saved);
}

function weekdayByDay(
  programDays: number[],
  given: { day: number; weekday: number }[],
): Map<number, number> {
  const expected = new Set(programDays);
  const assigned = new Map<number, number>();
  const usedWeekdays = new Set<number>();

  for (const item of given) {
    if (!expected.has(item.day) || assigned.has(item.day)) {
      throw new ScheduleRejected("Вкажи день тижня для кожного дня програми");
    }
    if (usedWeekdays.has(item.weekday)) {
      throw new ScheduleRejected("Кожен день програми має свій день тижня");
    }
    usedWeekdays.add(item.weekday);
    assigned.set(item.day, item.weekday);
  }

  if (assigned.size !== expected.size) {
    throw new ScheduleRejected("Вкажи день тижня для кожного дня програми");
  }

  return assigned;
}

function datesByProgramDay(assigned: Map<number, number>): Map<number, string[]> {
  const dates = new Map<number, string[]>();
  for (const [day, weekday] of assigned) {
    dates.set(day, datesForWeekday(weekday));
  }
  return dates;
}

export async function getLibraryPrograms(): Promise<LibraryProgramRow[]> {
  return listLibraryPrograms();
}

export async function getUserPrograms(userId: number): Promise<UserProgramRow[]> {
  return listUserPrograms(userId);
}

export async function getExercises(): Promise<CatalogExerciseRow[]> {
  return listExercises();
}

export async function getProgramImage(id: number): Promise<string | null> {
  return findProgramImage(id);
}

export async function getProgram(
  id: number,
  userId: number | null,
): Promise<TrainingProgram | null> {
  const program = await findProgramById(id);
  if (!program) {
    return null;
  }
  if (!program.individual) {
    return program;
  }
  if (userId === null) {
    return null;
  }
  const owns = await userHasProgram(userId, id);
  return owns ? program : null;
}

export async function removeProgramFromAccount(userId: number, programId: number): Promise<void> {
  const program = await findProgramById(programId);
  if (!program || !(await userHasProgram(userId, programId))) {
    throw new ProgramNotOnAccount();
  }
  if (program.individual) {
    await deleteIndividualProgram(programId);
    return;
  }
  await unlinkUserProgram(userId, programId);
}

export async function chooseLibraryProgram(
  userId: number,
  programId: number,
  weekdays: SelectProgramBody["weekdays"],
): Promise<void> {
  const program = await findProgramById(programId);
  if (!program || program.individual) {
    throw new LibraryProgramNotFound();
  }
  if (await userHasProgram(userId, programId)) {
    throw new ProgramAlreadyChosen();
  }

  const assigned = weekdayByDay(
    program.workouts().map((workout) => workout.day),
    weekdays,
  );
  const workouts = await listWorkoutIds(programId);
  const sessions = workouts.flatMap((workout) => {
    const weekday = assigned.get(workout.day);
    if (weekday === undefined) {
      throw new ScheduleRejected("Вкажи день тижня для кожного дня програми");
    }
    return datesForWeekday(weekday).map((date) => ({ workoutId: workout.id, date }));
  });

  await linkUserProgram(userId, programId, sessions);
}

export async function buildIndividualProgram(
  userId: number,
  body: IndividualProgramBody,
): Promise<number> {
  const name = body.name.trim();
  if (name === "") {
    throw new IndividualProgramRejected("Вкажіть назву програми");
  }
  if (!PROGRAM_GROUPS.includes(body.group)) {
    throw new IndividualProgramRejected("Оберіть групу програми");
  }
  if (body.workouts.length === 0) {
    throw new IndividualProgramRejected("Додайте хоча б один день");
  }

  const days = new Set<number>();
  for (const workout of body.workouts) {
    if (days.has(workout.day)) {
      throw new IndividualProgramRejected("День уже є в програмі");
    }
    days.add(workout.day);
    if (!WORKOUT_TYPES.includes(workout.type)) {
      throw new IndividualProgramRejected("Тип тренування має бути strength, cardio або yoga");
    }
    if (workout.exercises.length === 0) {
      throw new IndividualProgramRejected("У кожному дні має бути хоча б одна вправа");
    }
    const exerciseIds = new Set<number>();
    for (const item of workout.exercises) {
      if (exerciseIds.has(item.exerciseId)) {
        throw new IndividualProgramRejected("У дні ця вправа вже є");
      }
      exerciseIds.add(item.exerciseId);
      if ((item.repetitions === null) === (item.duration === null)) {
        throw new IndividualProgramRejected("Вкажи або кількість повторів, або тривалість у секундах");
      }
      if (item.duration !== null && item.load !== null) {
        throw new IndividualProgramRejected("Вага снаряда є лише у вправи на повтори");
      }
      if (item.load !== null && (!Number.isFinite(item.load) || item.load <= 0)) {
        throw new IndividualProgramRejected("Вага снаряда має бути більшою за нуль");
      }
    }
  }

  const assigned = weekdayByDay(
    body.workouts.map((workout) => workout.day),
    body.workouts.map((workout) => ({ day: workout.day, weekday: workout.weekday })),
  );

  const profile = await findProfileByUserId(userId);
  if (!profile) {
    throw new ProfileNotFound();
  }

  const ids = [
    ...new Set(body.workouts.flatMap((workout) => workout.exercises.map((item) => item.exerciseId))),
  ];
  const exercises = await findExercisesByIds(ids);
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  for (const id of ids) {
    if (!byId.has(id)) {
      throw new IndividualProgramRejected("Вправу не знайдено");
    }
  }

  const builder = new IndividualProgramBuilder(name, body.group);
  builder.setProfile(profile);
  for (const workout of body.workouts) {
    builder.addWorkout(workout.day, workout.type);
    for (const item of workout.exercises) {
      const exercise = byId.get(item.exerciseId);
      if (!exercise) {
        throw new IndividualProgramRejected("Вправу не знайдено");
      }
      if (!exercise.weighted && item.load !== null) {
        throw new IndividualProgramRejected("У цієї вправи немає ваги снаряда");
      }
      builder.addExercise(workout.day, assignmentFor(exercise, item));
    }
  }

  return insertIndividualProgram(userId, builder.build(), datesByProgramDay(assigned));
}

function blockedDaysMessage(days: number[]): string {
  const list = [...days].sort((left, right) => left - right).join(", ");
  if (days.length === 1) {
    return `День ${list} уже стоїть у календарі. Його можна змінити, але не прибрати.`;
  }
  return `Дні ${list} уже стоять у календарі. Їх можна змінити, але не прибрати.`;
}

async function assembleLibraryProgram(
  body: LibraryProgramBody,
): Promise<{ program: TrainingProgram; image: string | null }> {
  const name = body.name.trim();
  const image = body.image?.trim() ? body.image.trim() : null;
  if (name === "") {
    throw new LibraryProgramRejected("Вкажіть назву програми");
  }
  if (!PROGRAM_GROUPS.includes(body.group)) {
    throw new LibraryProgramRejected("Оберіть групу програми");
  }
  if (body.workouts.length === 0) {
    throw new LibraryProgramRejected("Додайте хоча б один день");
  }

  const days = new Set<number>();
  for (const workout of body.workouts) {
    if (days.has(workout.day)) {
      throw new LibraryProgramRejected("День уже є в програмі");
    }
    days.add(workout.day);
    if (!WORKOUT_TYPES.includes(workout.type)) {
      throw new LibraryProgramRejected("Тип тренування має бути strength, cardio або yoga");
    }
    if (workout.exercises.length === 0) {
      throw new LibraryProgramRejected("У кожному дні має бути хоча б одна вправа");
    }
    const exerciseIds = new Set<number>();
    for (const item of workout.exercises) {
      if (exerciseIds.has(item.exerciseId)) {
        throw new LibraryProgramRejected("У дні ця вправа вже є");
      }
      exerciseIds.add(item.exerciseId);
      if ((item.repetitions === null) === (item.duration === null)) {
        throw new LibraryProgramRejected("Вкажи або кількість повторів, або тривалість у секундах");
      }
    }
  }

  const ids = [
    ...new Set(body.workouts.flatMap((workout) => workout.exercises.map((item) => item.exerciseId))),
  ];
  const exercises = await findExercisesByIds(ids);
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  for (const id of ids) {
    if (!byId.has(id)) {
      throw new LibraryProgramRejected("Вправу не знайдено");
    }
  }

  const program = new TrainingProgram(0, name, false, body.group);
  for (const workout of body.workouts) {
    program.addWorkout(workout.day, workout.type);
    for (const item of workout.exercises) {
      const exercise = byId.get(item.exerciseId);
      if (!exercise) {
        throw new LibraryProgramRejected("Вправу не знайдено");
      }
      const assignment =
        item.duration !== null && item.repetitions === null
          ? new TimedAssignment(exercise, item.duration)
          : new RepetitionAssignment(exercise, item.repetitions ?? 0, null);
      program.workoutOn(workout.day)?.addExercise(assignment);
    }
  }

  return { program, image };
}

export async function buildLibraryProgram(body: LibraryProgramBody): Promise<number> {
  const { program, image } = await assembleLibraryProgram(body);
  return insertLibraryProgram(program, image);
}

export async function changeLibraryProgram(id: number, body: LibraryProgramBody): Promise<number> {
  const { program, image } = await assembleLibraryProgram(body);
  const scheduled = await listScheduledWorkoutDays(id);
  const nextDays = new Set(program.workouts().map((workout) => workout.day));
  const blocked = scheduled.filter((day) => !nextDays.has(day));
  if (blocked.length > 0) {
    throw new LibraryProgramRejected(blockedDaysMessage(blocked));
  }
  const saved = await replaceLibraryProgram(id, program, image);
  if (saved === null) {
    throw new LibraryProgramNotFound();
  }
  return saved;
}
