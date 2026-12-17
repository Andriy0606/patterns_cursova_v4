import { calendarDate } from "../../../domain/TrainingSession.js";
import { User } from "../../../domain/User.js";
import { Workout } from "../../../domain/Workout.js";
import {
  countClientCompletedSessions,
  countClients,
  listCompletedWorkoutSessions,
} from "../repository/reports-repository.js";

export class ReportPeriodRejected extends Error {
  constructor() {
    super("Початок періоду пізніше за кінець");
  }
}

export type PopularWorkout = {
  workoutId: number;
  programName: string;
  day: number;
  count: number;
};

export async function reportsForAdmin(
  from: string,
  to: string,
): Promise<{
  workouts: PopularWorkout[];
  averageActivity: number;
  completedSessions: number;
  clients: number;
}> {
  if (from > to) {
    throw new ReportPeriodRejected();
  }

  const [rows, completedSessions, clients] = await Promise.all([
    listCompletedWorkoutSessions(from, to),
    countClientCompletedSessions(from, to),
    countClients(),
  ]);

  const byWorkout = new Map<number, { day: number; type: string; programName: string; dates: Date[] }>();
  for (const row of rows) {
    const group = byWorkout.get(row.workoutId) ?? {
      day: row.day,
      type: row.type,
      programName: row.programName,
      dates: [],
    };
    group.dates.push(calendarDate(row.date));
    byWorkout.set(row.workoutId, group);
  }

  const fromDate = calendarDate(from);
  const toDate = calendarDate(to);
  const workouts = [...byWorkout.entries()]
    .map(([workoutId, group]) => ({
      workoutId,
      programName: group.programName,
      day: group.day,
      count: new Workout(group.day, group.type, group.dates).popularity(fromDate, toDate),
    }))
    .filter((item) => item.count > 0)
    .sort(
      (left, right) =>
        right.count - left.count ||
        left.programName.localeCompare(right.programName, "uk") ||
        left.day - right.day,
    );

  return {
    workouts,
    averageActivity: User.averageActivity(fromDate, toDate, completedSessions, clients),
    completedSessions,
    clients,
  };
}
