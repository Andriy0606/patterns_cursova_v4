import type { Exercise } from "./Exercise.js";
import type { Profile } from "./Profile.js";

/** Призначення вправи в дні. Числа лежать у конкретному підкласі. */
export abstract class ExerciseAssignment {
  constructor(readonly exercise: Exercise) {}

  abstract calories(profile: Profile, coefficient: number): number;
}
