import { completed } from "./Completed.js";
import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Profile } from "./Profile.js";
import { rejectStateAction, type SessionState } from "./SessionState.js";

/**
 * Заняття йде. Вправи записуються сюди.
 * Калорії рахує CalorieStrategy дня; finish() заняття записує вже пораховане число.
 */
export class InProgress implements SessionState {
  start(): SessionState {
    return rejectStateAction("start");
  }

  miss(): SessionState {
    return rejectStateAction("miss");
  }

  finish(): SessionState {
    return completed;
  }

  record(_assignment: ExerciseAssignment): void {}

  calories(_profile: Profile, _stored: number | null, _performed: readonly ExerciseAssignment[]): number {
    throw new Error("calories are calculated by CalorieStrategy");
  }
}

export const inProgress = new InProgress();
