import "dotenv/config";
import { TrainingProgram } from "../domain/TrainingProgram.js";
import { getPool } from "./connection.js";
import {
  countLibraryPrograms,
  insertExercise,
  insertLibraryProgram,
} from "../modules/programs/repository/programs-repository.js";

async function seed(): Promise<void> {
  const existing = await countLibraryPrograms();
  if (existing > 0) {
    console.log(`Library already has ${existing} program(s), skip seed`);
    return;
  }

  const bench = await insertExercise({
    name: "Жим штанги лежачи",
    muscles: ["Груди"],
    difficulty: "medium",
    equipment: ["штанга", "лавка"],
  });
  const fly = await insertExercise({
    name: "Розведення гантелей",
    muscles: ["Груди"],
    difficulty: "easy",
    equipment: ["гантелі"],
  });
  const incline = await insertExercise({
    name: "Жим на похилій лавці",
    muscles: ["Груди"],
    difficulty: "medium",
    equipment: ["штанга", "лавка"],
  });
  const curl = await insertExercise({
    name: "Згинання рук з гантелями",
    muscles: ["Руки"],
    difficulty: "easy",
    equipment: ["гантелі"],
  });
  const squat = await insertExercise({
    name: "Присідання зі штангою",
    muscles: ["Ноги"],
    difficulty: "hard",
    equipment: ["штанга"],
  });
  const crunch = await insertExercise({
    name: "Скручування",
    muscles: ["Прес"],
    difficulty: "easy",
    equipment: [],
  });
  const row = await insertExercise({
    name: "Тяга штанги в нахилі",
    muscles: ["Спина"],
    difficulty: "medium",
    equipment: ["штанга"],
  });
  const burpee = await insertExercise({
    name: "Берпі",
    muscles: ["Фул баді"],
    difficulty: "hard",
    equipment: [],
  });

  const chestPower = new TrainingProgram(0, "Сила грудей", false, "Груди");
  chestPower.addWorkout(1, "strength");
  chestPower.workoutOn(1)?.addExercise(bench, 10);
  chestPower.workoutOn(1)?.addExercise(fly, 12);

  const chestPress = new TrainingProgram(0, "Жим і розведення", false, "Груди");
  chestPress.addWorkout(1, "strength");
  chestPress.workoutOn(1)?.addExercise(bench, 8);
  chestPress.workoutOn(1)?.addExercise(fly, 15);

  const chestUpper = new TrainingProgram(0, "Верх грудей", false, "Груди");
  chestUpper.addWorkout(1, "strength");
  chestUpper.workoutOn(1)?.addExercise(incline, 10);

  const arms = new TrainingProgram(0, "Об'єм рук", false, "Руки");
  arms.addWorkout(1, "strength");
  arms.workoutOn(1)?.addExercise(curl, 12);

  const legs = new TrainingProgram(0, "Сила ніг", false, "Ноги");
  legs.addWorkout(1, "strength");
  legs.workoutOn(1)?.addExercise(squat, 8);

  const core = new TrainingProgram(0, "Міцний прес", false, "Прес");
  core.addWorkout(1, "strength");
  core.workoutOn(1)?.addExercise(crunch, 20);

  const back = new TrainingProgram(0, "Широка спина", false, "Спина");
  back.addWorkout(1, "strength");
  back.workoutOn(1)?.addExercise(row, 10);

  const full = new TrainingProgram(0, "Повне тіло", false, "Фул баді");
  full.addWorkout(1, "cardio");
  full.workoutOn(1)?.addExercise(burpee, 15);

  for (const program of [
    chestPower,
    chestPress,
    chestUpper,
    arms,
    legs,
    core,
    back,
    full,
  ]) {
    const id = await insertLibraryProgram(program);
    console.log(`Inserted program #${id}: ${program.name}`);
  }
}

try {
  await seed();
} finally {
  await getPool().end();
}
