/**
 * Користувач з діаграми. Вхід і реєстрація лишаються в модулі auth.
 * averageActivity статичний: одне число по всіх клієнтах, не по одному акаунту.
 * completedSessions і clients не поля діаграми. Клас не читає базу.
 * friendRating: completedSessions — уже пораховані завершені заняття за період.
 */
export class User {
  constructor(
    readonly id: number,
    readonly name: string,
    readonly email: string,
    readonly password: string,
    readonly role: string,
  ) {
    if (!Number.isInteger(id) || id < 1) {
      throw new Error("user id must be a positive integer");
    }
    if (name.trim() === "") {
      throw new Error("user name is required");
    }
    if (email.trim() === "") {
      throw new Error("user email is required");
    }
    if (password === "") {
      throw new Error("user password is required");
    }
    if (role.trim() === "") {
      throw new Error("user role is required");
    }
  }

  /** Кількість завершених занять цього користувача в періоді. */
  friendRating(from: Date, to: Date, completedSessions: number): number {
    assertPeriod(from, to, "friend rating");
    if (!Number.isInteger(completedSessions) || completedSessions < 0) {
      throw new Error("completed sessions must be a non-negative integer");
    }
    return completedSessions;
  }

  static averageActivity(from: Date, to: Date, completedSessions: number, clients: number): number {
    assertPeriod(from, to, "activity");
    if (!Number.isInteger(completedSessions) || completedSessions < 0) {
      throw new Error("completed sessions must be a non-negative integer");
    }
    if (!Number.isInteger(clients) || clients < 0) {
      throw new Error("clients must be a non-negative integer");
    }
    if (clients === 0) {
      return 0;
    }
    return completedSessions / clients;
  }
}

function assertPeriod(from: Date, to: Date, label: string): void {
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    throw new Error(`${label} period is invalid`);
  }
  if (dayKey(from) > dayKey(to)) {
    throw new Error(`${label} period starts after it ends`);
  }
}

function dayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
