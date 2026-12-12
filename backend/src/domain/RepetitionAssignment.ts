import { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Exercise } from "./Exercise.js";
import type { Profile } from "./Profile.js";

/** Повтори і необов'язкова вага снаряда в кілограмах. */
export class RepetitionAssignment extends ExerciseAssignment {
  readonly repetitions: number;
  readonly load: number | null;

  constructor(exercise: Exercise, repetitions: number, load: number | null) {
    super(exercise);
    if (!Number.isInteger(repetitions) || repetitions < 1) {
      throw new Error("repetitions must be a positive integer");
    }
    if (load !== null && (!Number.isFinite(load) || load <= 0)) {
      throw new Error("load must be a positive number of kilograms");
    }
    this.repetitions = repetitions;
    this.load = load;
  }

  calories(profile: Profile, coefficient: number): number {
    return Math.round(coefficient * profile.weight * this.repetitions);
  }
}
