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

  const run = await insertExercise({
    name: "Біг на місці",
    muscles: ["Ноги"],
    difficulty: "easy",
    equipment: [],
    weighted: false,
  });
  const jumpRope = await insertExercise({
    name: "Стрибки на скакалці",
    muscles: ["Ноги"],
    difficulty: "medium",
    equipment: ["скакалка"],
    weighted: false,
  });
  const jumpingJack = await insertExercise({
    name: "Стрибки jumping jack",
    muscles: ["Фул баді"],
    difficulty: "easy",
    equipment: [],
    weighted: false,
  });
  const mountain = await insertExercise({
    name: "Скелелаз",
    muscles: ["Прес", "Ноги"],
    difficulty: "medium",
    equipment: [],
    weighted: false,
  });
  const childPose = await insertExercise({
    name: "Поза дитини",
    muscles: ["Спина"],
    difficulty: "easy",
    equipment: [],
    weighted: false,
  });
  const warrior = await insertExercise({
    name: "Поза воїна",
    muscles: ["Ноги"],
    difficulty: "medium",
    equipment: [],
    weighted: false,
  });
  const downDog = await insertExercise({
    name: "Собака мордою вниз",
    muscles: ["Спина", "Ноги"],
    difficulty: "easy",
    equipment: [],
    weighted: false,
  });
  const treePose = await insertExercise({
    name: "Поза дерева",
    muscles: ["Ноги"],
    difficulty: "easy",
    equipment: [],
    weighted: false,
  });

  const cardioStart = new TrainingProgram(0, "Кардіо для початківців", false, "Кардіо");
  cardioStart.addWorkout(1, "cardio");
  cardioStart.addWorkout(2, "cardio");
  cardioStart.workoutOn(1)?.addExercise(new TimedAssignment(run, 180));
  cardioStart.workoutOn(1)?.addExercise(new TimedAssignment(jumpingJack, 60));
  cardioStart.workoutOn(2)?.addExercise(new TimedAssignment(jumpRope, 90));
  cardioStart.workoutOn(2)?.addExercise(new TimedAssignment(run, 120));

  const cardioIntervals = new TrainingProgram(0, "Інтервальне кардіо", false, "Кардіо");
  cardioIntervals.addWorkout(1, "cardio");
  cardioIntervals.addWorkout(2, "cardio");
  cardioIntervals.workoutOn(1)?.addExercise(new TimedAssignment(jumpRope, 120));
  cardioIntervals.workoutOn(1)?.addExercise(new TimedAssignment(mountain, 60));
  cardioIntervals.workoutOn(2)?.addExercise(new TimedAssignment(burpee, 45));
  cardioIntervals.workoutOn(2)?.addExercise(new TimedAssignment(jumpingJack, 90));

  const yogaStart = new TrainingProgram(0, "Йога для початківців", false, "Йога");
  yogaStart.addWorkout(1, "yoga");
  yogaStart.addWorkout(2, "yoga");
  yogaStart.workoutOn(1)?.addExercise(new TimedAssignment(childPose, 90));
  yogaStart.workoutOn(1)?.addExercise(new TimedAssignment(downDog, 60));
  yogaStart.workoutOn(2)?.addExercise(new TimedAssignment(warrior, 60));
  yogaStart.workoutOn(2)?.addExercise(new TimedAssignment(treePose, 60));

  const yogaFlex = new TrainingProgram(0, "Йога на гнучкість", false, "Йога");
  yogaFlex.addWorkout(1, "yoga");
  yogaFlex.workoutOn(1)?.addExercise(new TimedAssignment(downDog, 90));
  yogaFlex.workoutOn(1)?.addExercise(new TimedAssignment(childPose, 120));
  yogaFlex.workoutOn(1)?.addExercise(new TimedAssignment(warrior, 60));

  for (const program of [
    chestPower,
    chestPress,
    chestUpper,
    arms,
    legs,
    core,
    back,
    full,
    cardioStart,
    cardioIntervals,
    yogaStart,
    yogaFlex,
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
