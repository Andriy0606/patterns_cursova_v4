import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Profile } from "./Profile.js";
import { inProgress } from "./InProgress.js";
import { rejectStateAction, type SessionState } from "./SessionState.js";

/** Пропущене теж можна почати. */
export class Missed implements SessionState {
  start(): SessionState {
    return inProgress;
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

  calories(_profile: Profile, _stored: number | null, _performed: readonly ExerciseAssignment[]): number {
    return rejectStateAction("calories");
  }
}

export const missed = new Missed();
