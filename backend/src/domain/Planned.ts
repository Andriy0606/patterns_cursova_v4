import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Profile } from "./Profile.js";
import { inProgress } from "./InProgress.js";
import { missed } from "./Missed.js";
import { rejectStateAction, type SessionState } from "./SessionState.js";

/** Заплановане: можна почати або позначити пропущеним. */
export class Planned implements SessionState {
  start(): SessionState {
    return inProgress;
  }

  miss(): SessionState {
    return missed;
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

export const planned = new Planned();
