import type { Exercise } from "./Exercise.js";

/** День програми. repetitions тримаються на зв'язку з Exercise, не в самій вправі. */
export class Workout {
  private readonly items: { exercise: Exercise; repetitions: number }[] = [];

  constructor(
    readonly day: number,
    readonly type: string,
  ) {}

  addExercise(exercise: Exercise, repetitions: number): void {
    if (repetitions < 1) {
      throw new Error("repetitions must be positive");
    }
    this.items.push({ exercise, repetitions });
  }

  /** Вправи цього дня разом із кількістю повторів (асоціація з діаграми). */
  exercises(): readonly { exercise: Exercise; repetitions: number }[] {
    return this.items;
  }

  /**
   * Кількість TrainingSession цього Workout за період.
   * Повна реалізація з'явиться разом із сесіями; поки заглушка.
   */
  popularity(_from: Date, _to: Date): number {
    return 0;
  }
}
