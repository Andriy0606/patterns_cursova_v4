import { findProgramById, listLibraryPrograms } from "../repository/programs-repository.js";
import type { LibraryProgramRow } from "../repository/programs-repository.js";
import type { TrainingProgram } from "../../../domain/TrainingProgram.js";

export async function getLibraryPrograms(): Promise<LibraryProgramRow[]> {
  return listLibraryPrograms();
}

export async function getProgram(id: number): Promise<TrainingProgram | null> {
  return findProgramById(id);
}
