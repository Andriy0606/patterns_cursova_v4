import type { FastifyReply, FastifyRequest } from "fastify";
import type { ExerciseAssignment } from "../../../domain/ExerciseAssignment.js";
import { RepetitionAssignment } from "../../../domain/RepetitionAssignment.js";
import { TimedAssignment } from "../../../domain/TimedAssignment.js";
import { readUserId } from "../../auth/user-cookie.js";
import type { IndividualProgramBody, SelectProgramBody } from "../schema/programs-schema.js";
import {
  IndividualProgramRejected,
  LibraryProgramNotFound,
  ProfileNotFound,
  ProgramAlreadyChosen,
  ProgramNotOnAccount,
  ScheduleRejected,
  buildIndividualProgram,
  chooseLibraryProgram,
  getExercises,
  getLibraryPrograms,
  getProgram,
  getUserPrograms,
  removeProgramFromAccount,
} from "../service/programs-service.js";

function exerciseView(item: ExerciseAssignment) {
  const exercise = item.exercise;
  const shared = {
    id: exercise.id,
    name: exercise.name,
    muscles: exercise.muscles,
    difficulty: exercise.difficulty,
    equipment: exercise.equipment,
    image: exercise.image,
  };
  if (item instanceof RepetitionAssignment) {
    return { ...shared, repetitions: item.repetitions, duration: null, load: item.load };
  }
  if (item instanceof TimedAssignment) {
    return { ...shared, repetitions: null, duration: item.duration, load: null };
  }
  throw new Error("workout exercise link must be repetitions or duration");
}

export async function listLibrary(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const programs = await getLibraryPrograms();
  await reply.send(programs);
}

export async function listMine(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  const programs = await getUserPrograms(userId);
  await reply.send(programs);
}

export async function listExercises(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const exercises = await getExercises();
  await reply.send(exercises);
}

export async function getById(
  request: FastifyRequest<{ Params: { id: number } }>,
  reply: FastifyReply,
): Promise<void> {
  const program = await getProgram(request.params.id, readUserId(request));
  if (!program) {
    await reply.code(404).send({ message: "Програму не знайдено" });
    return;
  }

  await reply.send({
    id: program.id,
    name: program.name,
    individual: program.individual,
    group: program.group,
    workouts: program.workouts().map((workout) => ({
      day: workout.day,
      type: workout.type,
      exercises: workout.exercises().map((item) => exerciseView(item)),
    })),
  });
}

export async function chooseLibrary(
  request: FastifyRequest<{ Params: { id: number }; Body: SelectProgramBody }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    await chooseLibraryProgram(userId, request.params.id, request.body.weekdays);
    await reply.code(204).send();
  } catch (error) {
    if (error instanceof LibraryProgramNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof ProgramAlreadyChosen) {
      await reply.code(409).send({ message: error.message });
      return;
    }
    if (error instanceof ScheduleRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function releaseMine(
  request: FastifyRequest<{ Params: { id: number } }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    await removeProgramFromAccount(userId, request.params.id);
    await reply.code(204).send();
  } catch (error) {
    if (error instanceof ProgramNotOnAccount) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    throw error;
  }
}

export async function createIndividual(
  request: FastifyRequest<{ Body: IndividualProgramBody }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = readUserId(request);
  if (userId === null) {
    await reply.code(401).send({ message: "Потрібно увійти" });
    return;
  }

  try {
    const id = await buildIndividualProgram(userId, request.body);
    await reply.code(201).send({ id });
  } catch (error) {
    if (error instanceof ProfileNotFound) {
      await reply.code(404).send({ message: error.message });
      return;
    }
    if (error instanceof IndividualProgramRejected || error instanceof ScheduleRejected) {
      await reply.code(400).send({ message: error.message });
      return;
    }
    throw error;
  }
}
