import { calendarDate, calendarDay } from "../../../domain/TrainingSession.js";
import {
  deleteChallenge,
  insertChallenge,
  listChallenges,
  listUserChallengeProgress,
  updateChallenge,
  type ChallengeCatalogRow,
} from "../repository/challenges-repository.js";
import type { ChallengeBody } from "../schema/challenges-schema.js";

export class ChallengeRejected extends Error {}

export class ChallengeNotFound extends Error {}

export type MyChallenge = ChallengeCatalogRow & { progress: number };

function dayFrom(iso: string, message: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    throw new ChallengeRejected(message);
  }
  const date = calendarDate(iso);
  if (calendarDay(date) !== iso) {
    throw new ChallengeRejected(message);
  }
  return date;
}

function validatedDraft(draft: ChallengeBody): {
  name: string;
  goal: number;
  start: string;
  end: string;
} {
  const name = draft.name.trim();
  if (name === "") {
    throw new ChallengeRejected("Вкажи назву");
  }
  if (!Number.isInteger(draft.goal) || draft.goal < 1) {
    throw new ChallengeRejected("Ціль має бути цілим числом більшим за нуль");
  }
  const start = dayFrom(draft.start, "Вкажи початок");
  const end = dayFrom(draft.end, "Вкажи кінець");
  if (end < start) {
    throw new ChallengeRejected("Кінець періоду раніше за початок");
  }
  return {
    name,
    goal: draft.goal,
    start: calendarDay(start),
    end: calendarDay(end),
  };
}

function asCatalog(saved: { id: number; name: string; goal: number; start: Date; end: Date }): ChallengeCatalogRow {
  return {
    id: saved.id,
    name: saved.name,
    goal: saved.goal,
    start: calendarDay(saved.start),
    end: calendarDay(saved.end),
  };
}

export async function addChallenge(draft: ChallengeBody): Promise<ChallengeCatalogRow> {
  const saved = await insertChallenge(validatedDraft(draft));
  return asCatalog(saved);
}

export async function changeChallenge(id: number, draft: ChallengeBody): Promise<ChallengeCatalogRow> {
  const saved = await updateChallenge(id, validatedDraft(draft));
  if (!saved) {
    throw new ChallengeNotFound("Челендж не знайдено");
  }
  return asCatalog(saved);
}

export async function removeChallenge(id: number): Promise<void> {
  const removed = await deleteChallenge(id);
  if (!removed) {
    throw new ChallengeNotFound("Челендж не знайдено");
  }
}

export async function getChallenges(): Promise<ChallengeCatalogRow[]> {
  return listChallenges();
}

export async function getMyChallenges(userId: number): Promise<MyChallenge[]> {
  const rows = await listUserChallengeProgress(userId);
  return rows.map((item) => ({
    id: item.challenge.id,
    name: item.challenge.name,
    goal: item.challenge.goal,
    start: calendarDay(item.challenge.start),
    end: calendarDay(item.challenge.end),
    progress: item.progress,
  }));
}
