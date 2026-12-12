import { calendarDay } from "../../domain/TrainingSession.js";

/** 1 — понеділок … 7 — неділя. Чотири дати, перша — сьогодні, якщо день збігся. */
export function datesForWeekday(weekday: number, today = new Date()): string[] {
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) {
    throw new Error("weekday must be 1..7");
  }

  const target = weekday === 7 ? 0 : weekday;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const delta = (target - start.getDay() + 7) % 7;
  const dates: string[] = [];

  for (let week = 0; week < 4; week += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + delta + week * 7);
    dates.push(calendarDay(date));
  }

  return dates;
}
