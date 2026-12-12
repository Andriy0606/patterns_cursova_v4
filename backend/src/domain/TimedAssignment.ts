import { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Exercise } from "./Exercise.js";
import type { Profile } from "./Profile.js";

/** Тривалість у секундах. Ваги снаряда немає. */
export class TimedAssignment extends ExerciseAssignment {
  readonly duration: number;

  constructor(exercise: Exercise, duration: number) {
    super(exercise);
    if (!Number.isInteger(duration) || duration < 1) {
      throw new Error("duration must be a positive integer of seconds");
    }
    this.duration = duration;
  }

  calories(profile: Profile, coefficient: number): number {
    return Math.round((coefficient * profile.weight * this.duration) / 3600);
  }
}
