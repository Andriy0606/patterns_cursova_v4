import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import { RepetitionAssignment } from "./RepetitionAssignment.js";
import type { CalorieStrategy } from "./CalorieStrategy.js";
import type { Profile } from "./Profile.js";

/** Силове. coefficient — MET для секунд. Повтори всюди множаться на 0.05. */
export class Strength implements CalorieStrategy {
  private readonly coefficient = 3;

  calories(profile: Profile, assignments: readonly ExerciseAssignment[]): number {
    return assignments.reduce(
      (sum, assignment) =>
        sum +
        assignment.calories(
          profile,
          assignment instanceof RepetitionAssignment ? 0.05 : this.coefficient,
        ),
      0,
    );
  }
}

export const strengthStrategy = new Strength();
