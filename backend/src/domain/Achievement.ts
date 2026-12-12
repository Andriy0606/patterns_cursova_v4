import type { SessionObserver } from "./SessionObserver.js";
import type { TrainingSession } from "./TrainingSession.js";

/**
 * Досягнення. rule — скільки занять треба завершити.
 * Дата вручення лежить на зв'язку з користувачем, не як поле діаграми.
 * completedBefore — уже завершені заняття цього користувача до поточного finish().
 */
export class Achievement implements SessionObserver {
  private awardedOn: Date | null;

  constructor(
    readonly id: number,
    readonly name: string,
    readonly rule: number,
    private readonly completedBefore: number,
    awardedOn: Date | null,
  ) {
    if (!Number.isInteger(id) || id < 1) {
      throw new Error("achievement id must be a positive integer");
    }
    if (name.trim() === "") {
      throw new Error("achievement name is required");
    }
    if (!Number.isInteger(rule) || rule < 1) {
      throw new Error("achievement rule must be a positive integer");
    }
    if (!Number.isInteger(completedBefore) || completedBefore < 0) {
      throw new Error("completed sessions must be a non-negative integer");
    }
    if (awardedOn !== null && Number.isNaN(awardedOn.getTime())) {
      throw new Error("awarded date is invalid");
    }
    this.awardedOn = awardedOn;
  }

  get awarded(): Date | null {
    return this.awardedOn;
  }

  /** Один раз, коли завершених занять стає не менше за rule. */
  finished(session: TrainingSession): void {
    if (this.awardedOn !== null) {
      return;
    }
    if (this.completedBefore + 1 >= this.rule) {
      this.awardedOn = session.date;
    }
  }
}
