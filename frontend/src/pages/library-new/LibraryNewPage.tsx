import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import PhotoField from "../../components/photo-field/PhotoField.tsx";
import { useSession } from "../../lib/session.tsx";
import "./library-new.css";

const PROGRAM_GROUPS = ["Груди", "Руки", "Ноги", "Прес", "Спина", "Фул баді", "Кардіо", "Йога"] as const;

const WORKOUT_TYPES = [
  { value: "strength", label: "Силове" },
  { value: "cardio", label: "Кардіо" },
  { value: "yoga", label: "Йога" },
] as const;

const STEPS = ["Назва", "Дні", "Вправи"] as const;

type ProgramGroup = (typeof PROGRAM_GROUPS)[number];
type WorkoutType = (typeof WORKOUT_TYPES)[number]["value"];
type MeasureKind = "repetitions" | "duration";

type CatalogExercise = {
  id: number;
  name: string;
  muscles: string[];
};

type DraftExercise = {
  exerciseId: number;
  repetitions: number | null;
  duration: number | null;
};

type WorkoutDraft = {
  day: number;
  type: WorkoutType;
  exercises: DraftExercise[];
};

function exerciseDraftLabel(item: DraftExercise): string {
  if (item.duration !== null) {
    return `${item.duration} с`;
  }
  return `${item.repetitions} повт.`;
}

type LoadedProgram = {
  name: string;
  individual: boolean;
  group: string;
  image: string | null;
  workouts: {
    day: number;
    type: string;
    exercises: {
      id: number;
      repetitions: number | null;
      duration: number | null;
    }[];
  }[];
};

function isProgramGroup(value: string): value is ProgramGroup {
  return PROGRAM_GROUPS.some((group) => group === value);
}

function isWorkoutType(value: string): value is WorkoutType {
  return WORKOUT_TYPES.some((item) => item.value === value);
}

export default function LibraryNewPage() {
  const navigate = useNavigate();
  const { id: idParam } = useParams();
  const programId = idParam === undefined ? null : Number(idParam);
  const editing = programId !== null;
  const { user } = useSession();
  const [ready, setReady] = useState(!editing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [group, setGroup] = useState<ProgramGroup | null>(null);
  const [image, setImage] = useState("");
  const [workouts, setWorkouts] = useState<WorkoutDraft[]>([]);
  const [dayValue, setDayValue] = useState("1");
  const [dayType, setDayType] = useState<WorkoutType>("strength");
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const [catalog, setCatalog] = useState<CatalogExercise[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [exerciseQuery, setExerciseQuery] = useState("");
  const [exerciseId, setExerciseId] = useState("");
  const [measureKind, setMeasureKind] = useState<MeasureKind>("repetitions");
  const [measure, setMeasure] = useState("10");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (user?.role !== "admin") {
      return;
    }
    let cancelled = false;

    async function loadCatalog() {
      try {
        const response = await fetch("/api/exercises");
        if (!response.ok) {
          throw new Error("Не вдалося завантажити каталог вправ");
        }
        const data = (await response.json()) as CatalogExercise[];
        if (!cancelled) {
          setCatalog(data);
        }
      } catch {
        if (!cancelled) {
          setCatalogError("Не вдалося завантажити каталог вправ");
        }
      }
    }

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== "admin" || programId === null) {
      return;
    }
    if (!Number.isInteger(programId) || programId < 1) {
      setLoadError("Програму не знайдено");
      setReady(true);
      return;
    }

    let cancelled = false;

    async function loadProgram() {
      try {
        const response = await fetch(`/api/programs/${programId}`);
        const payload = (await response.json().catch(() => null)) as (LoadedProgram & { message?: string }) | null;
        if (!response.ok || !payload) {
          throw new Error(payload?.message ?? "Програму не знайдено");
        }
        if (payload.individual) {
          throw new Error("Індивідуальну програму тут не змінюють");
        }
        if (!isProgramGroup(payload.group)) {
          throw new Error("Оберіть групу програми");
        }
        const workouts = payload.workouts.map((workout) => {
          if (!isWorkoutType(workout.type)) {
            throw new Error("Тип тренування має бути strength, cardio або yoga");
          }
          return {
            day: workout.day,
            type: workout.type,
            exercises: workout.exercises.map((item) => ({
              exerciseId: item.id,
              repetitions: item.repetitions,
              duration: item.duration,
            })),
          };
        });
        workouts.sort((left, right) => left.day - right.day);
        if (cancelled) {
          return;
        }
        const lastDay = workouts[workouts.length - 1]?.day ?? 0;
        setName(payload.name);
        setGroup(payload.group);
        setImage(payload.image ?? "");
        setWorkouts(workouts);
        setActiveDay(workouts[0]?.day ?? null);
        setDayValue(String(lastDay + 1));
        setReady(true);
      } catch (caught) {
        if (!cancelled) {
          setLoadError(caught instanceof Error ? caught.message : "Програму не знайдено");
          setReady(true);
        }
      }
    }

    void loadProgram();
    return () => {
      cancelled = true;
    };
  }, [programId, user?.role]);

  if (user && user.role !== "admin") {
    return <Navigate to="/home" replace />;
  }

  if (editing && !ready) {
    return (
      <main className="library-new">
        <AppHeader />
        <Link className="library-new__back" to="/home">
          До звітів
        </Link>
        <h1>Змінити програму</h1>
        <p className="library-new__lead">Завантаження…</p>
      </main>
    );
  }

  if (editing && loadError) {
    return (
      <main className="library-new">
        <AppHeader />
        <Link className="library-new__back" to="/programs/library">
          До бібліотеки
        </Link>
        <h1>Змінити програму</h1>
        <p className="library-new__error">{loadError}</p>
      </main>
    );
  }

  const activeWorkout = workouts.find((workout) => workout.day === activeDay) ?? null;
  const query = exerciseQuery.trim().toLocaleLowerCase("uk");
  const visibleCatalog = catalog.filter((exercise) => {
    if (query === "") {
      return true;
    }
    const haystack = `${exercise.name} ${exercise.muscles.join(" ")}`.toLocaleLowerCase("uk");
    return haystack.includes(query) || String(exercise.id) === exerciseId;
  });

  function goNext() {
    setError(null);
    if (step === 0) {
      if (name.trim() === "") {
        setError("Вкажіть назву програми");
        return;
      }
      if (!group) {
        setError("Оберіть групу програми");
        return;
      }
    }
    if (step === 1) {
      if (workouts.length === 0) {
        setError("Додайте хоча б один день");
        return;
      }
      setActiveDay((current) => current ?? workouts[0].day);
    }
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function addDay() {
    setError(null);
    const day = Number(dayValue);
    if (!Number.isInteger(day) || day < 1) {
      setError("День має бути цілим числом від 1");
      return;
    }
    if (workouts.some((workout) => workout.day === day)) {
      setError("Цей день уже є");
      return;
    }
    const next = [...workouts, { day, type: dayType, exercises: [] }].sort(
      (left, right) => left.day - right.day,
    );
    setWorkouts(next);
    setActiveDay((current) => current ?? day);
    setDayValue(String(day + 1));
  }

  function changeDayType(day: number, type: WorkoutType) {
    setWorkouts((current) =>
      current.map((workout) => (workout.day === day ? { ...workout, type } : workout)),
    );
  }

  function changeExerciseAmount(day: number, id: number, amount: number) {
    if (!Number.isInteger(amount) || amount < 1) {
      return;
    }
    setWorkouts((current) =>
      current.map((workout) =>
        workout.day !== day
          ? workout
          : {
              ...workout,
              exercises: workout.exercises.map((item) => {
                if (item.exerciseId !== id) {
                  return item;
                }
                return item.duration !== null
                  ? { ...item, duration: amount }
                  : { ...item, repetitions: amount };
              }),
            },
      ),
    );
  }

  function removeDay(day: number) {
    const next = workouts.filter((workout) => workout.day !== day);
    setWorkouts(next);
    setActiveDay((current) => (current === day ? (next[0]?.day ?? null) : current));
  }

  function addExercise() {
    setError(null);
    if (activeDay === null) {
      setError("Спочатку додайте день");
      return;
    }
    const id = Number(exerciseId);
    const amount = Number(measure);
    const day = workouts.find((workout) => workout.day === activeDay);
    if (!day) {
      setError("Спочатку додайте день");
      return;
    }
    if (!Number.isInteger(id) || id < 1) {
      setError("Оберіть вправу");
      return;
    }
    if (!Number.isInteger(amount) || amount < 1) {
      setError(measureKind === "duration" ? "Тривалість має бути більшою за нуль" : "Кількість повторів має бути більшою за нуль");
      return;
    }
    if (day.exercises.some((item) => item.exerciseId === id)) {
      setError("У цьому дні така вправа вже є");
      return;
    }
    const draft: DraftExercise =
      measureKind === "duration"
        ? { exerciseId: id, repetitions: null, duration: amount }
        : { exerciseId: id, repetitions: amount, duration: null };
    setWorkouts((current) =>
      current.map((workout) =>
        workout.day === activeDay ? { ...workout, exercises: [...workout.exercises, draft] } : workout,
      ),
    );
  }

  function removeExercise(day: number, id: number) {
    setWorkouts((current) =>
      current.map((workout) =>
        workout.day === day
          ? { ...workout, exercises: workout.exercises.filter((item) => item.exerciseId !== id) }
          : workout,
      ),
    );
  }

  async function submit() {
    setError(null);
    if (!group || workouts.some((workout) => workout.exercises.length === 0)) {
      setError("У кожному дні має бути хоча б одна вправа");
      return;
    }
    setPending(true);
    try {
      const response = await fetch(editing ? `/api/programs/library/${programId}` : "/api/programs/library", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          group,
          image: image.trim() === "" ? null : image.trim(),
          workouts: workouts.map((workout) => ({
            day: workout.day,
            type: workout.type,
            exercises: workout.exercises.map((item) => ({
              exerciseId: item.exerciseId,
              repetitions: item.repetitions,
              duration: item.duration,
            })),
          })),
        }),
      });
      const payload = (await response.json().catch(() => null)) as { id?: number; message?: string } | null;
      if (!response.ok || payload?.id === undefined) {
        const message = payload?.message;
        throw new Error(message && !message.includes("must ") ? message : "Не вдалося зібрати програму");
      }
      navigate(editing ? `/programs/library?group=${encodeURIComponent(group)}` : "/home");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не вдалося зібрати програму");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="library-new">
      <AppHeader />
      <Link className="library-new__back" to="/home">
        До звітів
      </Link>
      <h1>{editing ? "Змінити програму" : "Програма бібліотеки"}</h1>
      <p className="library-new__lead">
        {editing
          ? "Ця програма спільна: зміна зʼявиться в бібліотеці і в усіх, хто її вже обрав. День, який уже стоїть у календарі, можна змінити, але не прибрати."
          : "Назва, одна з шести груп, дні і вправи з каталогу. На дні або повтори, або секунди. Дні тижня клієнт обирає сам, коли бере програму."}
      </p>
      <ol className="library-new__steps">
        {STEPS.map((label, index) => (
          <li key={label} className={index === step ? "is-active" : undefined} aria-current={index === step ? "step" : undefined}>
            {label}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <section className="library-new__panel">
          <label>
            Назва
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <p className="library-new__label">Група</p>
          <ul className="library-new__groups">
            {PROGRAM_GROUPS.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  className={item === group ? "library-new__group is-active" : "library-new__group"}
                  onClick={() => setGroup(item)}
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
          <PhotoField label="Обкладинка" image={image} disabled={pending} onImage={setImage} />
        </section>
      ) : null}

      {step === 1 ? (
        <section className="library-new__panel">
          <div className="library-new__day-form">
            <label>
              День
              <input type="number" min={1} step={1} value={dayValue} onChange={(event) => setDayValue(event.target.value)} />
            </label>
            <label>
              Тип
              <select value={dayType} onChange={(event) => setDayType(event.target.value as WorkoutType)}>
                {WORKOUT_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn btn--ghost" type="button" onClick={addDay}>
              Додати день
            </button>
          </div>
          {workouts.length === 0 ? (
            <p className="library-new__empty">Днів ще немає.</p>
          ) : (
            <ul className="library-new__list">
              {workouts.map((workout) => (
                <li key={workout.day}>
                  <span>День {workout.day}</span>
                  <select
                    aria-label={`Тип дня ${workout.day}`}
                    value={workout.type}
                    onChange={(event) => changeDayType(workout.day, event.target.value as WorkoutType)}
                  >
                    {WORKOUT_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => removeDay(workout.day)}>
                    Прибрати
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {step === 2 ? (
        <section className="library-new__panel">
          {catalogError ? <p className="library-new__error">{catalogError}</p> : null}
          <ul className="library-new__groups">
            {workouts.map((workout) => (
              <li key={workout.day}>
                <button
                  type="button"
                  className={workout.day === activeDay ? "library-new__group is-active" : "library-new__group"}
                  onClick={() => setActiveDay(workout.day)}
                >
                  День {workout.day}
                </button>
              </li>
            ))}
          </ul>
          {activeWorkout ? (
            <>
              <div className="library-new__exercise-form">
                <label>
                  Знайти вправу
                  <input
                    type="search"
                    value={exerciseQuery}
                    placeholder="Назва або мʼязи"
                    onChange={(event) => setExerciseQuery(event.target.value)}
                  />
                </label>
                <label>
                  Вправа
                  <select value={exerciseId} onChange={(event) => setExerciseId(event.target.value)}>
                    <option value="">Оберіть</option>
                    {visibleCatalog.map((exercise) => (
                      <option key={exercise.id} value={exercise.id}>
                        {exercise.name} · {exercise.muscles.join(", ")}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="library-new__measure">
                  <label>
                    Як рахувати
                    <select value={measureKind} onChange={(event) => setMeasureKind(event.target.value as MeasureKind)}>
                      <option value="repetitions">Повтори</option>
                      <option value="duration">Секунди</option>
                    </select>
                  </label>
                  <label>
                    {measureKind === "duration" ? "Секунди" : "Повтори"}
                    <input type="number" min={1} step={1} value={measure} onChange={(event) => setMeasure(event.target.value)} />
                  </label>
                  <button className="btn btn--ghost" type="button" onClick={addExercise}>
                    Додати вправу
                  </button>
                </div>
              </div>
              {activeWorkout.exercises.length === 0 ? (
                <p className="library-new__empty">У цьому дні ще немає вправ.</p>
              ) : (
                <ul className="library-new__list">
                  {activeWorkout.exercises.map((item) => {
                    const exercise = catalog.find((entry) => entry.id === item.exerciseId);
                    return (
                      <li key={item.exerciseId}>
                        <span>
                          {exercise?.name ?? "Вправа"} · {exerciseDraftLabel(item)}
                        </span>
                        <label className="library-new__amount">
                          {item.duration !== null ? "Секунди" : "Повтори"}
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={item.duration ?? item.repetitions ?? ""}
                            onChange={(event) =>
                              changeExerciseAmount(activeWorkout.day, item.exerciseId, Number(event.target.value))
                            }
                          />
                        </label>
                        <button type="button" onClick={() => removeExercise(activeWorkout.day, item.exerciseId)}>
                          Прибрати
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          ) : null}
        </section>
      ) : null}

      {error ? <p className="library-new__error">{error}</p> : null}
      <div className="library-new__actions">
        {step > 0 ? (
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => {
              setError(null);
              setStep((current) => current - 1);
            }}
          >
            Назад
          </button>
        ) : null}
        {step < STEPS.length - 1 ? (
          <button className="btn" type="button" onClick={goNext}>
            Далі
          </button>
        ) : (
          <button className="btn" type="button" disabled={pending} onClick={() => void submit()}>
            {pending ? (editing ? "Зберігаємо…" : "Збираємо…") : editing ? "Зберегти" : "Зібрати програму"}
          </button>
        )}
      </div>
    </main>
  );
}
