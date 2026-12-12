import type { ExerciseAssignment } from "./ExerciseAssignment.js";
import type { Profile } from "./Profile.js";
import type { Workout } from "./Workout.js";
import { completed } from "./Completed.js";
import { inProgress } from "./InProgress.js";
import { missed } from "./Missed.js";
import { planned } from "./Planned.js";
import type { SessionObserver } from "./SessionObserver.js";
import type { SessionState } from "./SessionState.js";

/** Календарний день без часу, у локальній даті сервера. */
export function calendarDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calendarDate(isoDay: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDay);
  if (!match) {
    throw new Error("session date must be YYYY-MM-DD");
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/**
 * State: одне заняття, не шаблон дня.
 * Статусу рядком немає. У таблиці лишаються дата, калорії і слід start():
 * калорії є — завершене; start() був, калорій немає — йде;
 * дата раніше за сьогодні і початку не було — пропущене; інакше заплановане.
 */
export class TrainingSession {
  private readonly performed: ExerciseAssignment[] = [];

  private constructor(
    readonly date: Date,
    private calorieCount: number | null,
    private state: SessionState,
  ) {}

  static plan(date: Date): TrainingSession {
    if (Number.isNaN(date.getTime())) {
      throw new Error("session date is invalid");
    }
    return new TrainingSession(date, null, planned);
  }

  static restore(
    date: Date,
    calories: number | null,
    started: boolean,
    today = new Date(),
  ): TrainingSession {
    if (calories !== null && (!Number.isInteger(calories) || calories < 0)) {
      throw new Error("session calories must be a non-negative integer");
    }

    let state: SessionState = planned;
    if (calories !== null) {
      state = completed;
    } else if (started) {
      state = inProgress;
    } else if (calendarDay(date) < calendarDay(today)) {
      state = missed;
    }

    return new TrainingSession(date, calories, state);
  }

  /** Слід виклику start(), не поле діаграми і не рядок статусу. */
  hasStarted(): boolean {
    return this.state === inProgress || this.state === completed;
  }

  /** Збережене число. null, поки finish() його не записав. */
  storedCalories(): number | null {
    return this.calorieCount;
  }

  start(): void {
    this.state = this.state.start();
  }

  miss(): void {
    this.state = this.state.miss();
  }

  /**
   * Бере ціле число з CalorieStrategy дня і зберігає його.
   * Після переходу в Completed повідомляє спостерігачів. Якщо finish() відхилено, виклику немає.
   */
  finish(workout: Workout, profile: Profile, observers: readonly SessionObserver[] = []): void {
    const next = this.state.finish();
    const calories = workout.calories(profile);
    if (!Number.isInteger(calories) || calories < 0) {
      throw new Error("session calories must be a non-negative integer");
    }
    this.calorieCount = calories;
    this.state = next;
    for (const observer of observers) {
      observer.finished(this);
    }
  }

  /** Один запис на вправу. Повторний виклик замінює попередній, поки стан це дозволяє. */
  record(assignment: ExerciseAssignment): void {
    this.state.record(assignment);
    const index = this.performed.findIndex((item) => item.exercise.id === assignment.exercise.id);
    if (index >= 0) {
      this.performed[index] = assignment;
      return;
    }
    this.performed.push(assignment);
  }

  calories(profile: Profile): number {
    return this.state.calories(profile, this.calorieCount, this.performed);
  }
}

export type SessionPhase = "planned" | "missed" | "inProgress" | "completed";

/** Той самий розбір, що й restore: для відповіді клієнту, не колонка в базі. */
export function sessionPhase(session: TrainingSession, today = new Date()): SessionPhase {
  if (session.storedCalories() !== null) {
    return "completed";
  }
  if (session.hasStarted()) {
    return "inProgress";
  }
  if (calendarDay(session.date) < calendarDay(today)) {
    return "missed";
  }
  return "planned";
}
