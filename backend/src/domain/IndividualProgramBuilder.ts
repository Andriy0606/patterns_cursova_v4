import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import { Profile } from "./Profile.js";
import { TrainingProgram } from "./TrainingProgram.js";

const WORKOUT_TYPES = ["strength", "cardio", "yoga"] as const;

/**
 * Builder лише для індивідуальної програми.
 * Профіль читає, програму не зберігає: build() віддає зібраний TrainingProgram.
 */
export class IndividualProgramBuilder {
  private profile: Profile | null = null;
  private readonly program: TrainingProgram;

  constructor(name: string, group: string) {
    this.program = new TrainingProgram(0, name, true, group);
  }

  setProfile(profile: Profile): void {
    this.profile = profile;
  }

  addWorkout(day: number, type: string): void {
    if (!WORKOUT_TYPES.includes(type as (typeof WORKOUT_TYPES)[number])) {
      throw new Error("Workout.type must be strength, cardio or yoga");
    }
    this.program.addWorkout(day, type);
  }

  /** Передає призначення в день. Далі це Workout.addExercise. */
  addExercise(day: number, assignment: ExerciseAssignment): void {
    const workout = this.program.workoutOn(day);
    if (!workout) {
      throw new Error(`Workout for day ${day} does not exist`);
    }
    if (workout.exercises().some((item) => item.exercise.id === assignment.exercise.id)) {
      throw new Error(`Exercise ${assignment.exercise.id} is already on day ${day}`);
    }
    workout.addExercise(assignment);
  }

  build(): TrainingProgram {
    if (!this.profile) {
      throw new Error("Profile is required");
    }
    if (this.program.workouts().length === 0) {
      throw new Error("TrainingProgram needs at least one workout");
    }
    for (const workout of this.program.workouts()) {
      if (workout.exercises().length === 0) {
        throw new Error(`Workout for day ${workout.day} needs an exercise`);
      }
    }
    return this.program;
  }
}
