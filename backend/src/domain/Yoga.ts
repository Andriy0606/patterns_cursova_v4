import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import { RepetitionAssignment } from "./RepetitionAssignment.js";
import type { CalorieStrategy } from "./CalorieStrategy.js";
import type { Profile } from "./Profile.js";

/** Йога. coefficient — MET для секунд. Повтори всюди множаться на 0.05. */
export class Yoga implements CalorieStrategy {
  private readonly coefficient = 2.5;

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

export const yogaStrategy = new Yoga();
