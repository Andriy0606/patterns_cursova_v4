import type { Challenge } from "./Challenge.js";
import type { SessionObserver } from "./SessionObserver.js";
import { calendarDay, type TrainingSession } from "./TrainingSession.js";

/** Прогрес користувача в одному челенджі. */
export class ChallengeProgress implements SessionObserver {
  constructor(
    private progressCount: number,
    readonly challenge: Challenge,
  ) {
    if (!Number.isInteger(progressCount) || progressCount < 0) {
      throw new Error("challenge progress must be a non-negative integer");
    }
  }

  get progress(): number {
    return this.progressCount;
  }

  /** Одне завершене заняття в межах челенджу. Після goal число не росте. */
  finished(session: TrainingSession): void {
    const day = calendarDay(session.date);
    const start = calendarDay(this.challenge.start);
    const end = calendarDay(this.challenge.end);
    if (day < start || day > end || this.progressCount >= this.challenge.goal) {
      return;
    }
    this.progressCount += 1;
  }
}
