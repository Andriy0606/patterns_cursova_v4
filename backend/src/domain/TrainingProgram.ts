import { Workout } from "./Workout.js";

/**
 * Composite: програма містить тренування (Workout),
 * кожне тренування посилається на вправи з каталогу.
 */
export class TrainingProgram {
  private readonly workoutList: Workout[] = [];

  constructor(
    readonly id: number,
    readonly name: string,
    readonly individual: boolean,
    readonly group: string,
  ) {
    if (group.trim() === "") {
      throw new Error("TrainingProgram.group is required");
    }
  }

  addWorkout(day: number, type: string): void {
    if (this.workoutList.some((workout) => workout.day === day)) {
      throw new Error(`Workout for day ${day} already exists`);
    }
    this.workoutList.push(new Workout(day, type));
  }

  /** Склад програми (композиція з діаграми). */
  workouts(): readonly Workout[] {
    return this.workoutList;
  }

  workoutOn(day: number): Workout | undefined {
    return this.workoutList.find((workout) => workout.day === day);
  }
}
