import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Profile } from "./Profile.js";
import { rejectStateAction, type SessionState } from "./SessionState.js";

/** Завершене: віддає збережені калорії і знову не починається. */
export class Completed implements SessionState {
  start(): SessionState {
    return rejectStateAction("start");
  }

  miss(): SessionState {
    return rejectStateAction("miss");
  }

  finish(): SessionState {
    return rejectStateAction("finish");
  }

  record(_assignment: ExerciseAssignment): void {
    rejectStateAction("record");
  }

  calories(_profile: Profile, stored: number | null, _performed: readonly ExerciseAssignment[]): number {
    if (stored === null) {
      throw new Error("completed session has no calories");
    }
    return stored;
  }
}

export const completed = new Completed();
