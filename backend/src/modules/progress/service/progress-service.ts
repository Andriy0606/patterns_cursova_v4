import {
  listBodyWeightsBetween,
  listBurnedCalories,
  listCompletedCounts,
  type CalorieTotal,
  type CompletedCount,
  type WeightPoint,
} from "../../weights/repository/weights-repository.js";

export class ProgressPeriodRejected extends Error {
  constructor() {
    super("Початок періоду пізніше за кінець");
  }
}

export async function progressForUser(
  userId: number,
  from: string,
  to: string,
): Promise<{ weights: WeightPoint[]; calories: CalorieTotal[]; sessions: CompletedCount[] }> {
  if (from > to) {
    throw new ProgressPeriodRejected();
  }
  const [weights, calories, sessions] = await Promise.all([
    listBodyWeightsBetween(userId, from, to),
    listBurnedCalories(userId, from, to),
    listCompletedCounts(userId, from, to),
  ]);
  return { weights, calories, sessions };
}
