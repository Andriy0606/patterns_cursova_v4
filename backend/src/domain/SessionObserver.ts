import type { TrainingSession } from "./TrainingSession.js";

/**
 * Observer: заняття повідомляє спостерігачів лише після успішного finish().
 * Окремих attach і notify на діаграмі немає.
 */
export interface SessionObserver {
  finished(session: TrainingSession): void;
}
