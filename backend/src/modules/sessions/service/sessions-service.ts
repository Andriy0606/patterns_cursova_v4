import { Reminder } from "../../../domain/Reminder.js";
import { WeightRecord } from "../../../domain/WeightRecord.js";
import { RepetitionAssignment } from "../../../domain/RepetitionAssignment.js";
import { sessionPhase, type TrainingSession } from "../../../domain/TrainingSession.js";
import {
  listAwardedAchievements,
  listOpenAchievements,
  saveAward,
} from "../../achievements/repository/achievements-repository.js";
import {
  listChallengeSnapshots,
  listUserChallengeProgress,
  saveChallengeProgress,
} from "../../challenges/repository/challenges-repository.js";
import { findProfileByUserId, findWorkoutById } from "../../programs/repository/programs-repository.js";
import { saveReminder } from "../../reminders/repository/reminders-repository.js";
import {
  findBodyWeight,
  listBodyWeights,
  saveBodyWeight,
} from "../../weights/repository/weights-repository.js";
import {
  findUserSession,
  listSessionLoads,
  listUserSessions,
  saveSessionFinish,
  saveSessionLoad,
  saveSessionStart,
  type UserSessionView,
} from "../repository/sessions-repository.js";

export class SessionNotFound extends Error {
  constructor() {
    super("Заняття не знайдено");
  }
}

export class SessionStartRejected extends Error {
  constructor() {
    super("Це заняття вже не можна почати");
  }
}

export class SessionFinishRejected extends Error {
  constructor() {
    super("Це заняття не можна завершити");
  }
}

export class SessionProfileNotFound extends Error {
  constructor() {
    super("Профіль не знайдено");
  }
}

export class SessionLoadsMissing extends Error {
  constructor() {
    super("Спочатку вкажи вагу снаряда для кожної вправи");
  }
}

export class SessionBodyWeightMissing extends Error {
  constructor() {
    super("Спочатку вкажи вагу тіла");
  }
}

export class SessionRecordRejected extends Error {
  constructor(
    message: string,
    readonly status: 400 | 409,
  ) {
    super(message);
  }
}

function notesFor(
  date: string,
  state: UserSessionView["state"],
  awards: { name: string; awarded: string }[],
  challenges: { name: string; progress: number; goal: number; start: string; end: string }[],
): Pick<UserSessionView, "awards" | "challenges"> {
  if (state !== "completed") {
    return { awards: [], challenges: [] };
  }
  return {
    awards: awards.filter((item) => item.awarded === date).map((item) => ({ name: item.name })),
    challenges: challenges
      .filter((item) => date >= item.start && date <= item.end)
      .map((item) => ({ name: item.name, progress: item.progress, goal: item.goal })),
  };
}

async function viewOf(
  userId: number,
  found: {
    id: number;
    date: string;
    day: number;
    programId: number;
    programName: string;
    session: TrainingSession;
  },
): Promise<UserSessionView> {
  const state = sessionPhase(found.session);
  const [awards, challenges, bodyWeight] = await Promise.all([
    listAwardedAchievements(userId),
    listChallengeSnapshots(userId),
    findBodyWeight(userId, found.date),
  ]);
  return {
    id: found.id,
    date: found.date,
    day: found.day,
    programId: found.programId,
    programName: found.programName,
    state,
    calories: found.session.storedCalories(),
    loads: await listSessionLoads(userId, found.id),
    bodyWeight,
    ...notesFor(found.date, state, awards, challenges),
  };
}

export async function getUserSessions(userId: number): Promise<UserSessionView[]> {
  const [sessions, awards, challenges, weights] = await Promise.all([
    listUserSessions(userId),
    listAwardedAchievements(userId),
    listChallengeSnapshots(userId),
    listBodyWeights(userId),
  ]);
  const weightByDate = new Map(weights.map((item) => [item.date, item.weight]));
  return sessions.map((session) => ({
    ...session,
    bodyWeight: weightByDate.get(session.date) ?? null,
    ...notesFor(session.date, session.state, awards, challenges),
  }));
}

/** Planned і Missed переходять у InProgress. Повторний старт стан відхиляє. */
export async function startUserSession(userId: number, sessionId: number): Promise<UserSessionView> {
  const found = await findUserSession(userId, sessionId);
  if (!found) {
    throw new SessionNotFound();
  }

  try {
    found.session.start();
  } catch (error) {
    if (error instanceof Error && error.message === "start is not allowed in this state") {
      throw new SessionStartRejected();
    }
    throw error;
  }

  const saved = await saveSessionStart(userId, found.id);
  if (!saved) {
    throw new SessionStartRejected();
  }

  return viewOf(userId, found);
}

/** InProgress бере калорії зі стратегії дня і стає Completed. */
export async function finishUserSession(userId: number, sessionId: number): Promise<UserSessionView> {
  const found = await findUserSession(userId, sessionId);
  if (!found) {
    throw new SessionNotFound();
  }

  const profile = await findProfileByUserId(userId);
  if (!profile) {
    throw new SessionProfileNotFound();
  }

  const workout = await findWorkoutById(found.workoutId);
  if (!workout) {
    throw new SessionNotFound();
  }

  if (sessionPhase(found.session) !== "inProgress") {
    throw new SessionFinishRejected();
  }

  const bodyWeight = await findBodyWeight(userId, found.date);
  if (bodyWeight === null) {
    throw new SessionBodyWeightMissing();
  }

  const loads = await listSessionLoads(userId, found.id);
  if (loads.some((item) => item.load === null)) {
    throw new SessionLoadsMissing();
  }

  const [challengeProgress, achievements] = await Promise.all([
    listUserChallengeProgress(userId),
    listOpenAchievements(userId),
  ]);
  const progressBefore = challengeProgress.map((item) => item.progress);
  const reminder = new Reminder(new Date());

  try {
    found.session.finish(workout, profile, [...challengeProgress, ...achievements, reminder]);
  } catch (error) {
    if (error instanceof Error && error.message === "finish is not allowed in this state") {
      throw new SessionFinishRejected();
    }
    throw error;
  }

  const calories = found.session.storedCalories();
  if (calories === null) {
    throw new SessionFinishRejected();
  }
  const saved = await saveSessionFinish(userId, found.id, calories);
  if (!saved) {
    throw new SessionFinishRejected();
  }

  for (let index = 0; index < challengeProgress.length; index += 1) {
    const item = challengeProgress[index];
    if (item.progress !== progressBefore[index]) {
      await saveChallengeProgress(userId, item);
    }
  }
  for (const achievement of achievements) {
    if (achievement.awarded !== null) {
      await saveAward(userId, achievement);
    }
  }
  await saveReminder(found.id, reminder.time);

  return viewOf(userId, found);
}

/** Вага тіла до тренування. Записується на дату заняття і стає поточною вагою профілю. */
export async function recordSessionBodyWeight(
  userId: number,
  sessionId: number,
  weight: number,
): Promise<UserSessionView> {
  const found = await findUserSession(userId, sessionId);
  if (!found) {
    throw new SessionNotFound();
  }
  if (sessionPhase(found.session) !== "inProgress") {
    throw new SessionRecordRejected("Вагу тіла можна вказати лише під час заняття", 409);
  }

  const profile = await findProfileByUserId(userId);
  if (!profile) {
    throw new SessionProfileNotFound();
  }

  const record = new WeightRecord(found.session.date, weight);
  profile.update(profile.gender, profile.age, record.weight, profile.height);
  await saveBodyWeight(userId, found.date, profile.weight);
  return viewOf(userId, found);
}

/** Кілограми цього заняття. Повтори беруться з плану, не з тіла запиту. */
export async function recordUserSessionLoad(
  userId: number,
  sessionId: number,
  exerciseId: number,
  load: number,
): Promise<UserSessionView> {
  const found = await findUserSession(userId, sessionId);
  if (!found) {
    throw new SessionNotFound();
  }

  const workout = await findWorkoutById(found.workoutId);
  if (!workout) {
    throw new SessionNotFound();
  }

  const plan = workout.exercises().find((item) => item.exercise.id === exerciseId);
  if (!(plan instanceof RepetitionAssignment) || !plan.exercise.weighted) {
    throw new SessionRecordRejected("Для цієї вправи вагу не записуємо", 400);
  }

  const assignment = new RepetitionAssignment(plan.exercise, plan.repetitions, load);
  try {
    found.session.record(assignment);
  } catch (error) {
    if (error instanceof Error && error.message === "record is not allowed in this state") {
      throw new SessionRecordRejected("Це заняття вже не приймає вагу", 409);
    }
    throw error;
  }

  const saved = await saveSessionLoad(
    userId,
    found.id,
    plan.exercise.id,
    plan.repetitions,
    load,
  );
  if (!saved) {
    throw new SessionRecordRejected("Це заняття вже не приймає вагу", 409);
  }

  return viewOf(userId, found);
}
