import type { SessionObserver } from "./SessionObserver.js";
import type { TrainingSession } from "./TrainingSession.js";

/** Нагадування. На діаграмі є лише час. */
export class Reminder implements SessionObserver {
  constructor(private timeValue: Date) {
    if (Number.isNaN(timeValue.getTime())) {
      throw new Error("reminder time is invalid");
    }
  }

  get time(): Date {
    return this.timeValue;
  }

  /** Час завершення цього заняття. Наступне нагадування від нього не залежить. */
  finished(_session: TrainingSession): void {
    this.timeValue = new Date();
  }
}
