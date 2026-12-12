import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import ExerciseCard from "./ExerciseCard.tsx";
import "./program-details.css";

const WORKOUT_TYPE_LABEL: Record<string, string> = {
  strength: "Силове",
  cardio: "Кардіо",
  yoga: "Йога",
};

type ProgramExercise = {
  id: number;
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
  repetitions: number | null;
  duration: number | null;
  load: number | null;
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

  const days = program
    ? [...program.workouts].sort((left, right) => left.day - right.day)
    : [];

  return (
    <main className="program-details rails--both">
      <AppHeader />
      <Link
        className="program-details__back"
        to={program?.individual ? "/home" : "/programs/library"}
      >
        {program?.individual ? "← На головну" : "← До бібліотеки"}
      </Link>

      {loading ? (
        <p className="program-details__status">Завантаження…</p>
      ) : error ? (
        <p className="program-details__status">{error}</p>
      ) : program ? (
        <>
          <h1>{program.name}</h1>
          <p className="program-details__lead">
            Вправи зібрані по днях програми.
          </p>

          {days.length > 0 ? (
            days.map((workout) => (
              <section key={workout.day} className="program-details__day">
                <h2>День {workout.day}</h2>
                <p className="program-details__day-type">
                  {WORKOUT_TYPE_LABEL[workout.type] ?? workout.type}
                </p>
                {workout.exercises.length > 0 ? (
                  <div className="program-details__grid">
                    {workout.exercises.map((exercise) => (
                      <ExerciseCard
                        key={`${workout.day}-${exercise.id}`}
                        name={exercise.name}
                        repetitions={exercise.repetitions}
                        duration={exercise.duration}
                        load={exercise.load}
                        muscles={exercise.muscles}
                        difficulty={exercise.difficulty}
                        equipment={exercise.equipment}
                        image={exercise.image}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="program-details__status">У цьому дні ще немає вправ.</p>
                )}
              </section>
            ))
          ) : (
            <p className="program-details__status">У програмі ще немає вправ.</p>
          )}
        </>
      ) : null}
    </main>
  );
}
