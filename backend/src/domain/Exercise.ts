/** Каталожна вправа. Лист у структурі Composite (на неї лише посилаються). */
export class Exercise {
  constructor(
    readonly id: number,
    readonly name: string,
    readonly muscles: string[],
    readonly difficulty: string,
    readonly equipment: string[],
    readonly image: string | null,
    readonly weighted: boolean,
  ) {
    if (muscles.length < 1) {
      throw new Error("Exercise.muscles must contain at least one muscle");
    }
  }
}
