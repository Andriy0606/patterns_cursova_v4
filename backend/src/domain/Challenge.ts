/** Челендж. Сам не спостерігач: прогрес лише посилається на нього. */
export class Challenge {
  constructor(
    readonly id: number,
    readonly name: string,
    readonly goal: number,
    readonly start: Date,
    readonly end: Date,
  ) {
    if (!Number.isInteger(id) || id < 1) {
      throw new Error("challenge id must be a positive integer");
    }
    if (name.trim() === "") {
      throw new Error("challenge name is required");
    }
    if (!Number.isInteger(goal) || goal < 1) {
      throw new Error("challenge goal must be a positive integer");
    }
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new Error("challenge dates are invalid");
    }
    if (end < start) {
      throw new Error("challenge end is before start");
    }
  }
}
