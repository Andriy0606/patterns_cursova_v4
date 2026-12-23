import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import { apiErrorMessage } from "../../lib/api-error-message.ts";
import "./programs-new.css";

const PROGRAM_GROUPS = ["Груди", "Руки", "Ноги", "Прес", "Спина", "Фул баді", "Кардіо", "Йога"] as const;

const WORKOUT_TYPES = [
  { value: "strength", label: "Силове" },
  { value: "cardio", label: "Кардіо" },
  { value: "yoga", label: "Йога" },
] as const;

const WEEKDAYS = [
  { value: 1, label: "Понеділок" },
  { value: 2, label: "Вівторок" },
  { value: 3, label: "Середа" },
  { value: 4, label: "Четвер" },
  { value: 5, label: "Пʼятниця" },
  { value: 6, label: "Субота" },
  { value: 7, label: "Неділя" },
] as const;

type ProgramGroup = (typeof PROGRAM_GROUPS)[number];
type WorkoutType = (typeof WORKOUT_TYPES)[number]["value"];

type CatalogExercise = {
  id: number;
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
  weighted: boolean;
};

type MeasureKind = "repetitions" | "duration";

type DraftExercise = {
  exerciseId: number;
  repetitions: number | null;
  duration: number | null;
  load: number | null;
};

type WorkoutDraft = {
  day: number;
  type: WorkoutType;
  weekday: number | null;
  exercises: DraftExercise[];
};

const STEPS = ["Назва", "Дні", "Вправи", "Дні тижня"] as const;

function exerciseDraftLabel(item: DraftExercise): string {
  if (item.duration !== null) {
    return `${item.duration} с`;
  }
  return `${item.repetitions} повт.`;
}

export default function ProgramsNewPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [group, setGroup] = useState<ProgramGroup | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutDraft[]>([]);
  const [dayValue, setDayValue] = useState("1");
  const [dayType, setDayType] = useState<WorkoutType>("strength");
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const [catalog, setCatalog] = useState<CatalogExercise[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [exerciseId, setExerciseId] = useState("");
  const [measureKind, setMeasureKind] = useState<MeasureKind>("repetitions");
  const [measure, setMeasure] = useState("10");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadCatalog() {
      try {
        const response = await fetch("/api/exercises");
        if (!response.ok) {
          throw new Error("Не вдалося завантажити вправи");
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
  }, []);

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
    if (step === 2 && workouts.some((workout) => workout.exercises.length === 0)) {
      setError("У кожному дні має бути хоча б одна вправа");
      return;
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
    const next = [...workouts, { day, type: dayType, weekday: null, exercises: [] }].sort(
      (left, right) => left.day - right.day,
    );
    setWorkouts(next);
    setActiveDay((current) => current ?? day);
  }

  function removeDay(day: number) {
    const next = workouts.filter((workout) => workout.day !== day);
    setWorkouts(next);
    setActiveDay((current) => {
      if (current !== day) {
        return current;
      }
      return next[0]?.day ?? null;
    });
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
      setError(
        measureKind === "duration"
          ? "Тривалість має бути більшою за нуль"
          : "Кількість повторів має бути більшою за нуль",
      );
      return;
    }
    if (day.exercises.some((item) => item.exerciseId === id)) {
      setError("У цьому дні така вправа вже є");
      return;
    }
    const draft: DraftExercise =
      measureKind === "duration"
        ? { exerciseId: id, repetitions: null, duration: amount, load: null }
        : { exerciseId: id, repetitions: amount, duration: null, load: null };
    setWorkouts((current) =>
      current.map((workout) =>
        workout.day === activeDay
          ? { ...workout, exercises: [...workout.exercises, draft] }
          : workout,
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
    if (workouts.some((workout) => workout.exercises.length === 0)) {
      setError("У кожному дні має бути хоча б одна вправа");
      return;
    }
    const usedWeekdays = new Set<number>();
    for (const workout of workouts) {
      if (workout.weekday === null) {
        setError("Вкажи день тижня для кожного дня програми");
        return;
      }
      if (usedWeekdays.has(workout.weekday)) {
        setError("Кожен день програми має свій день тижня");
        return;
      }
      usedWeekdays.add(workout.weekday);
    }
    if (!group) {
      setError("Оберіть групу програми");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/programs/individual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          group,
          workouts,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { id?: number; message?: string; code?: string }
        | null;

      if (response.status === 201 && payload?.id) {
        navigate(`/programs/${payload.id}`);
        return;
      }

      if (payload?.message && payload.code !== "FST_ERR_VALIDATION") {
        setError(payload.message);
        return;
      }

      setError(
        apiErrorMessage(
          response.status,
          payload,
          "Не вдалося зібрати програму. Спробуйте ще раз.",
        ),
      );
    } catch {
      setError("Немає зв'язку з сервером. Перевірте, що бекенд запущений.");
    } finally {
      setPending(false);
    }
  }

  const activeWorkout = workouts.find((workout) => workout.day === activeDay) ?? null;

  return (
    <main className="programs-new rails--both">
      <AppHeader />
      <Link className="programs-new__back" to="/home">
        ← На головну
      </Link>
      <h1>Індивідуальна програма</h1>
      <p className="programs-new__lead">
        Назва, дні, вправи і дні тижня. Профіль уже збережений після реєстрації,
        повторно його вводити не потрібно.
      </p>

      <ol className="programs-new__steps">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className={index === step ? "is-active" : undefined}
            aria-current={index === step ? "step" : undefined}
          >
            {label}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <section className="programs-new__panel">
          <label>
            Назва
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>
          <p className="programs-new__label">Група</p>
          <ul className="programs-new__group-list">
            {PROGRAM_GROUPS.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  className={item === group ? "programs-new__group is-active" : "programs-new__group"}
                  onClick={() => setGroup(item)}
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="programs-new__panel">
          <div className="programs-new__day-form">
            <label>
              День
              <input
                type="number"
                min={1}
                step={1}
                value={dayValue}
                onChange={(event) => setDayValue(event.target.value)}
              />
            </label>
            <label>
              Тип
              <select
                value={dayType}
                onChange={(event) => setDayType(event.target.value as WorkoutType)}
              >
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
            <p className="programs-new__empty">Днів ще немає.</p>
          ) : (
            <ul className="programs-new__list">
              {workouts.map((workout) => (
                <li key={workout.day}>
                  <span>
                    День {workout.day}
                    {" · "}
                    {WORKOUT_TYPES.find((item) => item.value === workout.type)?.label}
                  </span>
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
        <section className="programs-new__panel">
          {catalogError ? <p className="programs-new__error">{catalogError}</p> : null}
          <ul className="programs-new__group-list">
            {workouts.map((workout) => (
              <li key={workout.day}>
                <button
                  type="button"
                  className={
                    workout.day === activeDay
                      ? "programs-new__group is-active"
                      : "programs-new__group"
                  }
                  onClick={() => setActiveDay(workout.day)}
                >
                  День {workout.day}
                </button>
              </li>
            ))}
          </ul>
          {activeWorkout ? (
            <>
              <div className="programs-new__day-form">
                <label>
                  Вправа
                  <select
                    value={exerciseId}
                    onChange={(event) => setExerciseId(event.target.value)}
                  >
                    <option value="">Оберіть</option>
                    {catalog.map((exercise) => (
                      <option key={exercise.id} value={exercise.id}>
                        {exercise.name} · {exercise.muscles.join(", ")}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Як рахувати
                  <select
                    value={measureKind}
                    onChange={(event) => setMeasureKind(event.target.value as MeasureKind)}
                  >
                    <option value="repetitions">Повтори</option>
                    <option value="duration">Секунди</option>
                  </select>
                </label>
                <label>
                  {measureKind === "duration" ? "Секунди" : "Повтори"}
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={measure}
                    onChange={(event) => setMeasure(event.target.value)}
                  />
                </label>
                <button className="btn btn--ghost" type="button" onClick={addExercise}>
                  Додати вправу
                </button>
              </div>
              {activeWorkout.exercises.length === 0 ? (
                <p className="programs-new__empty">У цьому дні ще немає вправ.</p>
              ) : (
                <ul className="programs-new__list">
                  {activeWorkout.exercises.map((item) => {
                    const exercise = catalog.find((entry) => entry.id === item.exerciseId);
                    return (
                      <li key={item.exerciseId}>
                        <span>
                          {exercise?.name ?? "Вправа"} · {exerciseDraftLabel(item)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeExercise(activeWorkout.day, item.exerciseId)}
                        >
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

      {step === 3 ? (
        <section className="programs-new__panel">
          <p className="programs-new__empty">
            Кожен день програми отримує свій день тижня. Дати порахуються на чотири тижні.
          </p>
          <div className="programs-new__weekdays">
            {workouts.map((workout) => (
              <label key={workout.day}>
                День {workout.day}
                <select
                  value={workout.weekday ?? ""}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    setWorkouts((current) =>
                      current.map((item) =>
                        item.day === workout.day
                          ? {
                              ...item,
                              weekday: Number.isInteger(value) && value >= 1 ? value : null,
                            }
                          : item,
                      ),
                    );
                  }}
                >
                  <option value="">Оберіть</option>
                  {WEEKDAYS.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                      disabled={workouts.some(
                        (other) => other.day !== workout.day && other.weekday === item.value,
                      )}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </section>
      ) : null}

      {error ? <p className="programs-new__error">{error}</p> : null}

      <div className="programs-new__actions">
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
            {pending ? "Збираємо…" : "Зібрати програму"}
          </button>
        )}
      </div>
    </main>
  );
}
