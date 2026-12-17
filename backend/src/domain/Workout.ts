import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import { calorieStrategyFor, type CalorieStrategy } from "./CalorieStrategy.js";
import type { Profile } from "./Profile.js";

/** День програми. Вправи дня — це призначення, не картки каталогу. */
export class Workout {
  private readonly items: ExerciseAssignment[] = [];
  private readonly calorieStrategy: CalorieStrategy;
  /** Дати завершених занять цього дня. Не поле діаграми: їх приносить звіт. */
  private readonly completedOn: Date[];

  constructor(
    readonly day: number,
    readonly type: string,
    completedOn: readonly Date[] = [],
  ) {
    this.calorieStrategy = calorieStrategyFor(type);
    this.completedOn = completedOn.map((date) => {
      if (Number.isNaN(date.getTime())) {
        throw new Error("completed session date is invalid");
      }
      return date;
    });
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

  /** Кількість завершених занять цього дня, чия дата входить у період. */
  popularity(from: Date, to: Date): number {
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new Error("popularity period is invalid");
    }
    const start = dayKey(from);
    const end = dayKey(to);
    if (start > end) {
      throw new Error("popularity period starts after it ends");
    }
    return this.completedOn.filter((date) => {
      const day = dayKey(date);
      return day >= start && day <= end;
    }).length;
  }
}

function dayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
