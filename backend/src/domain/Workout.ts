import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import { calorieStrategyFor, type CalorieStrategy } from "./CalorieStrategy.js";
import type { Profile } from "./Profile.js";

/** День програми. Вправи дня — це призначення, не картки каталогу. */
export class Workout {
  private readonly items: ExerciseAssignment[] = [];
  private readonly calorieStrategy: CalorieStrategy;

  constructor(
    readonly day: number,
    readonly type: string,
  ) {
    this.calorieStrategy = calorieStrategyFor(type);
  }

  addExercise(assignment: ExerciseAssignment): void {
    this.items.push(assignment);
  }

  /** Призначення цього дня. */
  exercises(): readonly ExerciseAssignment[] {
    return this.items;
  }

  /** Питає CalorieStrategy цього дня. Число ще не лежить у занятті. */
  calories(profile: Profile): number {
    return this.calorieStrategy.calories(profile, this.items);
  }

  /**
   * Кількість TrainingSession цього Workout за період.
   * Повна реалізація з'явиться разом із сесіями; поки заглушка.
   */
  popularity(_from: Date, _to: Date): number {
    return 0;
  }
}
