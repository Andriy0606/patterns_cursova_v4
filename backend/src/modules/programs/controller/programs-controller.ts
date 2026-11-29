import type { FastifyReply, FastifyRequest } from "fastify";
import { getLibraryPrograms, getProgram } from "../service/programs-service.js";

export async function listLibrary(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const programs = await getLibraryPrograms();
  await reply.send(programs);
}

export async function getById(
  request: FastifyRequest<{ Params: { id: number } }>,
  reply: FastifyReply,
): Promise<void> {
  const program = await getProgram(request.params.id);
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
      exercises: workout.exercises().map((item) => ({
        id: item.exercise.id,
        name: item.exercise.name,
        muscles: item.exercise.muscles,
        difficulty: item.exercise.difficulty,
        equipment: item.exercise.equipment,
        image: item.exercise.image,
        repetitions: item.repetitions,
      })),
    })),
  });
}
