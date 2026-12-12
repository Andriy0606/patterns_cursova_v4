import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import { RepetitionAssignment } from "./RepetitionAssignment.js";
import type { CalorieStrategy } from "./CalorieStrategy.js";
import type { Profile } from "./Profile.js";

/** Кардіо. coefficient — MET для секунд. Повтори всюди множаться на 0.05. */
export class Cardio implements CalorieStrategy {
  private readonly coefficient = 8;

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

export const cardioStrategy = new Cardio();
