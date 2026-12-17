/** Запис ваги тіла. Належить профілю, окремо від ваги снаряда. */
export class WeightRecord {
  constructor(
    readonly date: Date,
    readonly weight: number,
  ) {
    if (Number.isNaN(date.getTime())) {
      throw new Error("weight record date is invalid");
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error("weight record must be positive");
    }
  }
}
