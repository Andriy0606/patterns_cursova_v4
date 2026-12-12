import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Profile } from "./Profile.js";
import { cardioStrategy } from "./Cardio.js";
import { strengthStrategy } from "./Strength.js";
import { yogaStrategy } from "./Yoga.js";

/**
 * Strategy: калорії дня. Число не зберігається, поки finish() не запише його в заняття.
 * Секунди беруть coefficient стратегії дня. Повтори завжди множаться на 0.05.
 */
export interface CalorieStrategy {
  calories(profile: Profile, assignments: readonly ExerciseAssignment[]): number;
}

export function calorieStrategyFor(type: string): CalorieStrategy {
  if (type === "strength") {
    return strengthStrategy;
  }
  if (type === "cardio") {
    return cardioStrategy;
  }
  if (type === "yoga") {
    return yogaStrategy;
  }
  throw new Error("Workout.type must be strength, cardio or yoga");
}
