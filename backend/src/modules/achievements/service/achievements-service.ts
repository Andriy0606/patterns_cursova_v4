import {
  deleteAchievement,
  insertAchievement,
  listAchievements,
  listMyAchievements,
  updateAchievement,
  type AchievementCatalogRow,
  type MyAchievementRow,
} from "../repository/achievements-repository.js";
import type { AchievementBody } from "../schema/achievements-schema.js";

export class AchievementRejected extends Error {}

export class AchievementNotFound extends Error {}

function validatedDraft(draft: AchievementBody): { name: string; rule: number } {
  const name = draft.name.trim();
  if (name === "") {
    throw new AchievementRejected("Вкажи назву");
  }
  if (!Number.isInteger(draft.rule) || draft.rule < 1) {
    throw new AchievementRejected("Правило має бути цілим числом більшим за нуль");
  }
  return { name, rule: draft.rule };
}

export async function addAchievement(draft: AchievementBody): Promise<AchievementCatalogRow> {
  return insertAchievement(validatedDraft(draft));
}

export async function changeAchievement(
  id: number,
  draft: AchievementBody,
): Promise<AchievementCatalogRow> {
  const saved = await updateAchievement(id, validatedDraft(draft));
  if (!saved) {
    throw new AchievementNotFound("Досягнення не знайдено");
  }
  return saved;
}

export async function removeAchievement(id: number): Promise<void> {
  const removed = await deleteAchievement(id);
  if (!removed) {
    throw new AchievementNotFound("Досягнення не знайдено");
  }
}

export async function getAchievements(): Promise<AchievementCatalogRow[]> {
  return listAchievements();
}

export async function getMyAchievements(userId: number): Promise<MyAchievementRow[]> {
  return listMyAchievements(userId);
}
