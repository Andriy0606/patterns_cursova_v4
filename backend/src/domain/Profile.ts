/** Склад User. update — єдина операція зміни цих полів. */
export class Profile {
  constructor(
    private genderValue: string,
    private ageValue: number,
    private weightValue: number,
    private heightValue: number,
  ) {}

  get gender(): string {
    return this.genderValue;
  }

  get age(): number {
    return this.ageValue;
  }

  get weight(): number {
    return this.weightValue;
  }

  get height(): number {
    return this.heightValue;
  }

  update(gender: string, age: number, weight: number, height: number): void {
    this.genderValue = gender;
    this.ageValue = age;
    this.weightValue = weight;
    this.heightValue = height;
  }
}
