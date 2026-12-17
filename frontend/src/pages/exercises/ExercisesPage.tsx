import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import PhotoField from "../../components/photo-field/PhotoField.tsx";
import { useSession } from "../../lib/session.tsx";
import "./exercises.css";

type CatalogExercise = {
  id: number;
  name: string;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
  weighted: boolean;
};

type ExerciseForm = {
  id: number | null;
  name: string;
  muscles: string;
  difficulty: string;
  equipment: string;
  image: string;
  weighted: boolean;
};

const DIFFICULTIES = [
  { value: "easy", label: "Легка" },
  { value: "medium", label: "Середня" },
  { value: "hard", label: "Важка" },
] as const;

const EMPTY_FORM: ExerciseForm = {
  id: null,
  name: "",
  muscles: "",
  difficulty: "medium",
  equipment: "",
  image: "",
  weighted: false,
};

function difficultyLabel(value: string): string {
  return DIFFICULTIES.find((item) => item.value === value)?.label ?? value;
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

function catalogCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 14) {
    return `${count} вправ`;
  }
  if (mod10 === 1) {
    return `${count} вправа`;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return `${count} вправи`;
  }
  return `${count} вправ`;
}

function formFromExercise(exercise: CatalogExercise): ExerciseForm {
  return {
    id: exercise.id,
    name: exercise.name,
    muscles: exercise.muscles.join(", "),
    difficulty: exercise.difficulty,
    equipment: exercise.equipment.join(", "),
    image: exercise.image ?? "",
    weighted: exercise.weighted,
  };
}

export default function ExercisesPage() {
  const { user } = useSession();
  const formRef = useRef<HTMLFormElement>(null);
  const [exercises, setExercises] = useState<CatalogExercise[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<ExerciseForm | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (user?.role !== "admin") {
      return;
    }
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/exercises");
        if (!response.ok) {
          throw new Error("Не вдалося завантажити вправи");
        }
        const data = (await response.json()) as CatalogExercise[];
        if (!cancelled) {
          setExercises(data);
        }
      } catch (caught) {
        if (!cancelled) {
          setExercises(null);
          setLoadError(caught instanceof Error ? caught.message : "Не вдалося завантажити вправи");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [user?.role]);

  if (user && user.role !== "admin") {
    return <Navigate to="/home" replace />;
  }

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError(null);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function openEdit(exercise: CatalogExercise) {
    setForm(formFromExercise(exercise));
    setFormError(null);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function updateForm(patch: Partial<ExerciseForm>) {
    setForm((current) => (current ? { ...current, ...patch } : current));
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || pending) {
      return;
    }

    const muscles = splitList(form.muscles);
    const equipment = splitList(form.equipment);
    if (form.name.trim() === "") {
      setFormError("Вкажи назву");
      return;
    }
    if (muscles.length < 1) {
      setFormError("Вкажи хоча б одну групу мʼязів");
      return;
    }
    if (form.difficulty.trim() === "") {
      setFormError("Вкажи складність");
      return;
    }

    const body = {
      name: form.name.trim(),
      muscles,
      difficulty: form.difficulty.trim(),
      equipment,
      image: form.image.trim() === "" ? null : form.image.trim(),
      weighted: form.weighted,
    };

    setPending(true);
    setFormError(null);
    try {
      const response = await fetch(form.id === null ? "/api/exercises" : `/api/exercises/${form.id}`, {
        method: form.id === null ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        const message = payload?.message;
        throw new Error(message && !message.includes("must ") ? message : "Не вдалося зберегти вправу");
      }
      const saved = payload as CatalogExercise;
      setExercises((current) => {
        const next = current ? current.filter((item) => item.id !== saved.id) : [];
        next.push(saved);
        next.sort((left, right) => left.name.localeCompare(right.name, "uk"));
        return next;
      });
      if (form.id === null) {
        setSearch("");
      }
      setForm(null);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Не вдалося зберегти вправу");
    } finally {
      setPending(false);
    }
  }

  const query = search.trim().toLocaleLowerCase("uk");
  const visible =
    exercises?.filter((exercise) => {
      if (query === "") {
        return true;
      }
      const haystack = [exercise.name, ...exercise.muscles, ...exercise.equipment]
        .join(" ")
        .toLocaleLowerCase("uk");
      return haystack.includes(query);
    }) ?? [];

  const difficultyOptions = DIFFICULTIES.some((item) => item.value === form?.difficulty)
    ? DIFFICULTIES
    : form && form.difficulty !== ""
      ? [...DIFFICULTIES, { value: form.difficulty, label: form.difficulty }]
      : DIFFICULTIES;

  return (
    <main className="exercises">
      <AppHeader />
      <Link className="exercises__back" to="/home">
        До звітів
      </Link>
      <h1>Вправи</h1>
      <p className="exercises__lead">
        Картка вправи в каталозі: назва, мʼязи, складність, фото, інвентар і чи є вага снаряда. Повтори й секунди
        задаються вже в програмі.
      </p>
      <div className="exercises__toolbar">
        <button className="btn" type="button" onClick={openCreate}>
          Нова вправа
        </button>
        <Link className="btn btn--ghost" to="/programs/library/new">
          Скласти програму
        </Link>
        <label className="exercises__search">
          Знайти
          <input
            type="search"
            value={search}
            placeholder="Назва, мʼязи або інвентар"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>

      {form ? (
        <form ref={formRef} className="exercises__form" onSubmit={handleSubmit}>
          <h2>{form.id === null ? "Нова вправа" : "Змінити вправу"}</h2>
          {form.id !== null ? (
            <p className="exercises__note">Ця картка спільна: зміна зʼявиться в усіх програмах, де є ця вправа.</p>
          ) : null}
          <label className="exercises__wide">
            Назва
            <input value={form.name} onChange={(event) => updateForm({ name: event.target.value })} />
          </label>
          <label className="exercises__wide">
            Мʼязи
            <input
              value={form.muscles}
              placeholder="Груди, Трицепс"
              onChange={(event) => updateForm({ muscles: event.target.value })}
            />
          </label>
          <label>
            Складність
            <select value={form.difficulty} onChange={(event) => updateForm({ difficulty: event.target.value })}>
              {difficultyOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="exercises__check">
            <input
              type="checkbox"
              checked={form.weighted}
              onChange={(event) => updateForm({ weighted: event.target.checked })}
            />
            Вправа зі снарядом
          </label>
          <label className="exercises__wide">
            Інвентар
            <input
              value={form.equipment}
              placeholder="гантелі, лавка"
              onChange={(event) => updateForm({ equipment: event.target.value })}
            />
          </label>
          <div className="exercises__wide">
            <PhotoField
              label="Фото"
              image={form.image}
              disabled={pending}
              onImage={(image) => updateForm({ image })}
            />
          </div>
          {formError ? <p className="exercises__error exercises__wide">{formError}</p> : null}
          <div className="exercises__actions exercises__wide">
            <button className="btn" type="submit" disabled={pending}>
              {pending ? "Збереження…" : form.id === null ? "Додати" : "Зберегти"}
            </button>
            <button className="btn btn--ghost" type="button" onClick={() => setForm(null)} disabled={pending}>
              Скасувати
            </button>
          </div>
        </form>
      ) : null}

      {loadError ? <p className="exercises__error">{loadError}</p> : null}
      {exercises === null && !loadError ? <p className="exercises__empty">Завантаження…</p> : null}
      {exercises ? (
        <section className="exercises__list-wrap">
          <p className="exercises__count">
            {query === "" ? catalogCount(exercises.length) : `Знайдено ${visible.length}`}
          </p>
          {visible.length === 0 ? (
            <p className="exercises__empty">{exercises.length === 0 ? "У каталозі ще немає вправ." : "Нічого не знайдено."}</p>
          ) : (
            <ul className="exercises__list">
              {visible.map((exercise) => (
                <li key={exercise.id} className={form?.id === exercise.id ? "is-editing" : undefined}>
                  <div className="exercises__photo">{exercise.image ? <img src={exercise.image} alt="" /> : null}</div>
                  <div className="exercises__text">
                    <p className="exercises__name">{exercise.name}</p>
                    <p className="exercises__meta">
                      {exercise.muscles.join(", ")} · {difficultyLabel(exercise.difficulty)} ·{" "}
                      {exercise.weighted ? "зі снарядом" : "без снаряда"}
                    </p>
                    <p className="exercises__meta">
                      {exercise.equipment.length > 0 ? exercise.equipment.join(", ") : "без інвентаря"}
                    </p>
                  </div>
                  <button className="btn btn--ghost exercises__edit" type="button" onClick={() => openEdit(exercise)}>
                    Змінити
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </main>
  );
}
