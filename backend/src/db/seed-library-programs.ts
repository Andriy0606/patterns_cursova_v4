import "dotenv/config";
import { RepetitionAssignment } from "../domain/RepetitionAssignment.js";
import { TimedAssignment } from "../domain/TimedAssignment.js";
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
    weighted: true,
  });
  const fly = await insertExercise({
    name: "Розведення гантелей",
    muscles: ["Груди"],
    difficulty: "easy",
    equipment: ["гантелі"],
    weighted: true,
  });
  const incline = await insertExercise({
    name: "Жим на похилій лавці",
    muscles: ["Груди"],
    difficulty: "medium",
    equipment: ["штанга", "лавка"],
    weighted: true,
  });
  const curl = await insertExercise({
    name: "Згинання рук з гантелями",
    muscles: ["Руки"],
    difficulty: "easy",
    equipment: ["гантелі"],
    weighted: true,
  });
  const squat = await insertExercise({
    name: "Присідання зі штангою",
    muscles: ["Ноги"],
    difficulty: "hard",
    equipment: ["штанга"],
    weighted: true,
  });
  const crunch = await insertExercise({
    name: "Скручування",
    muscles: ["Прес"],
    difficulty: "easy",
    equipment: [],
    weighted: false,
  });
  const row = await insertExercise({
    name: "Тяга штанги в нахилі",
    muscles: ["Спина"],
    difficulty: "medium",
    equipment: ["штанга"],
    weighted: true,
  });
  const burpee = await insertExercise({
    name: "Берпі",
    muscles: ["Фул баді"],
    difficulty: "hard",
    equipment: [],
    weighted: false,
  });

  const chestPower = new TrainingProgram(0, "Сила грудей", false, "Груди");
  chestPower.addWorkout(1, "strength");
  chestPower.addWorkout(2, "strength");
  chestPower.workoutOn(1)?.addExercise(new RepetitionAssignment(bench, 10, null));
  chestPower.workoutOn(2)?.addExercise(new RepetitionAssignment(fly, 12, null));

  const chestPress = new TrainingProgram(0, "Жим і розведення", false, "Груди");
  chestPress.addWorkout(1, "strength");
  chestPress.addWorkout(2, "strength");
  chestPress.workoutOn(1)?.addExercise(new RepetitionAssignment(bench, 8, null));
  chestPress.workoutOn(2)?.addExercise(new RepetitionAssignment(fly, 15, null));

  const chestUpper = new TrainingProgram(0, "Верх грудей", false, "Груди");
  chestUpper.addWorkout(1, "strength");
  chestUpper.workoutOn(1)?.addExercise(new RepetitionAssignment(incline, 10, null));

  const arms = new TrainingProgram(0, "Об'єм рук", false, "Руки");
  arms.addWorkout(1, "strength");
  arms.workoutOn(1)?.addExercise(new RepetitionAssignment(curl, 12, null));

  const legs = new TrainingProgram(0, "Сила ніг", false, "Ноги");
  legs.addWorkout(1, "strength");
  legs.workoutOn(1)?.addExercise(new RepetitionAssignment(squat, 8, null));

  const core = new TrainingProgram(0, "Міцний прес", false, "Прес");
  core.addWorkout(1, "strength");
  core.workoutOn(1)?.addExercise(new RepetitionAssignment(crunch, 20, null));

  const back = new TrainingProgram(0, "Широка спина", false, "Спина");
  back.addWorkout(1, "strength");
  back.workoutOn(1)?.addExercise(new RepetitionAssignment(row, 10, null));

  const full = new TrainingProgram(0, "Повне тіло", false, "Фул баді");
  full.addWorkout(1, "cardio");
  full.workoutOn(1)?.addExercise(new TimedAssignment(burpee, 15));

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
