import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ExerciseCard from "./ExerciseCard.tsx";
import "./program-details.css";

type ProgramExercise = {
  id: number;
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
  repetitions: number;
};

type ProgramWorkout = {
  day: number;
  type: string;
  exercises: ProgramExercise[];
};

type ProgramDetails = {
  id: number;
  name: string;
  individual: boolean;
  workouts: ProgramWorkout[];
};

type FlatExercise = ProgramExercise & {
  day: number;
  type: string;
};

export default function ProgramDetailsPage() {
  const { id } = useParams();
  const [program, setProgram] = useState<ProgramDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!id) {
        setError("Невірний ідентифікатор програми");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/programs/${id}`);
        if (response.status === 404) {
          throw new Error("Програму не знайдено");
        }
        if (!response.ok) {
          throw new Error("Не вдалося завантажити програму");
        }
        const data = (await response.json()) as ProgramDetails;
        if (!cancelled) {
          setProgram(data);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Немає зв'язку з сервером",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const exercises = useMemo((): FlatExercise[] => {
    if (!program) {
      return [];
    }
    return program.workouts.flatMap((workout) =>
      workout.exercises.map((exercise) => ({
        ...exercise,
        day: workout.day,
        type: workout.type,
      })),
    );
  }, [program]);

  return (
    <main className="program-details rails--both">
      <Link className="program-details__back" to="/programs/library">
        ← До бібліотеки
      </Link>

      {loading ? (
        <p className="program-details__status">Завантаження…</p>
      ) : error ? (
        <p className="program-details__status">{error}</p>
      ) : program ? (
        <>
          <h1>{program.name}</h1>
          <p className="program-details__lead">
            Усі вправи програми в одному списку. У картці — день, тип і повні
            дані вправи.
          </p>

          {exercises.length > 0 ? (
            <div className="program-details__grid">
              {exercises.map((exercise) => (
                <ExerciseCard
                  key={`${exercise.day}-${exercise.id}-${exercise.repetitions}`}
                  name={exercise.name}
                  day={exercise.day}
                  type={exercise.type}
                  repetitions={exercise.repetitions}
                  muscles={exercise.muscles}
                  difficulty={exercise.difficulty}
                  equipment={exercise.equipment}
                  image={exercise.image}
                />
              ))}
            </div>
          ) : (
            <p className="program-details__status">У програмі ще немає вправ.</p>
          )}
        </>
      ) : null}
    </main>
  );
}
