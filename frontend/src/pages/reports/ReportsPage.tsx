import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import { useSession } from "../../lib/session.tsx";
import "./reports.css";

type PopularWorkout = {
  workoutId: number;
  programName: string;
  day: number;
  count: number;
};

function iso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shift(day: string, amount: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const next = new Date(year, month - 1, date);
  next.setDate(next.getDate() + amount);
  return iso(next);
}

function countWord(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 14) {
    return many;
  }
  if (mod10 === 1) {
    return one;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return few;
  }
  return many;
}

function sessionLabel(count: number): string {
  return `${count} ${countWord(count, "заняття", "заняття", "занять")}`;
}

function activityCaption(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (!Number.isInteger(rounded)) {
    return "завершені заняття на одного клієнта";
  }
  const mod10 = rounded % 10;
  const mod100 = rounded % 100;
  if (mod100 >= 11 && mod100 <= 14) {
    return "завершених занять на одного клієнта";
  }
  if (mod10 === 1) {
    return "завершене заняття на одного клієнта";
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return "завершені заняття на одного клієнта";
  }
  return "завершених занять на одного клієнта";
}

function formatActivity(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export default function ReportsPage() {
  const { user } = useSession();
  const today = iso(new Date());
  const [from, setFrom] = useState(() => shift(today, -27));
  const [to, setTo] = useState(today);
  const [workouts, setWorkouts] = useState<PopularWorkout[] | null>(null);
  const [averageActivity, setAverageActivity] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "admin") {
      return;
    }
    if (from > to) {
      setWorkouts(null);
      setAverageActivity(null);
      setError("Початок періоду пізніше за кінець");
      return;
    }

    let cancelled = false;
    setError(null);

    async function load() {
      try {
        const response = await fetch(`/api/reports?from=${from}&to=${to}`);
        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as { message?: string } | null;
          throw new Error(payload?.message ?? "Не вдалося завантажити звіти");
        }
        const data = (await response.json()) as {
          workouts: PopularWorkout[];
          averageActivity: number;
        };
        if (!cancelled) {
          setWorkouts(data.workouts);
          setAverageActivity(data.averageActivity);
        }
      } catch (caught) {
        if (!cancelled) {
          setWorkouts(null);
          setAverageActivity(null);
          setError(caught instanceof Error ? caught.message : "Не вдалося завантажити звіти");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [from, to, user?.role]);

  if (user && user.role !== "admin") {
    return <Navigate to="/home" replace />;
  }

  return (
    <main className="reports">
      <AppHeader />
      <h1>Звіти</h1>
      <p className="reports__lead">Завершені заняття за обраний період.</p>
      <nav className="reports__nav" aria-label="Каталог">
        <Link to="/exercises">Вправи</Link>
        <Link to="/achievements">Досягнення</Link>
        <Link to="/challenges">Челенджі</Link>
        <Link to="/programs/library">Програми</Link>
        <Link to="/programs/library/new">Нова програма</Link>
      </nav>
      <div className="reports__range">
        <label>
          Від
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label>
          До
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
      </div>
      {error ? <p className="reports__empty">{error}</p> : null}
      {workouts === null && averageActivity === null && !error ? <p className="reports__empty">Завантаження…</p> : null}
      {averageActivity !== null ? (
        <section className="reports__section">
          <h2>Середня активність</h2>
          <div className="reports__average">
            <p className="reports__average-value">{formatActivity(averageActivity)}</p>
            <p className="reports__average-caption">{activityCaption(averageActivity)}</p>
          </div>
        </section>
      ) : null}
      {workouts ? (
        <section className="reports__section">
          <h2>Найпопулярніші тренування</h2>
          <p className="reports__hint">Дні програм, які завершили хоча б один раз. Індивідуальні теж у списку.</p>
          {workouts.length === 0 ? (
            <p className="reports__empty">Завершених занять за цей період немає.</p>
          ) : (
            <ol className="reports__list">
              {workouts.map((workout) => (
                <li key={workout.workoutId}>
                  <span>
                    {workout.programName}, день {workout.day}
                  </span>
                  <span>{sessionLabel(workout.count)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}
    </main>
  );
}
