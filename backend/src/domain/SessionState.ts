import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Profile } from "./Profile.js";

/**
 * State: заняття передає дію поточному стану.
 * Стан не зберігає заняття — один об'єкт підходить багатьом заняттям.
 */
export interface SessionState {
  start(): SessionState;
  miss(): SessionState;
  finish(): SessionState;
  record(assignment: ExerciseAssignment): void;
  calories(profile: Profile, stored: number | null, performed: readonly ExerciseAssignment[]): number;
}

export function rejectStateAction(action: string): never {
  throw new Error(`${action} is not allowed in this state`);
}
