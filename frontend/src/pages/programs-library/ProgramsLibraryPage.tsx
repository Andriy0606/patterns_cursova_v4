import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import Modal from "../../components/modal/Modal.tsx";
import { useSession } from "../../lib/session.tsx";
import ProgramCard from "./ProgramCard.tsx";
import "./programs-library.css";

const WEEKDAYS = [
  { value: 1, label: "Понеділок" },
  { value: 2, label: "Вівторок" },
  { value: 3, label: "Середа" },
  { value: 4, label: "Четвер" },
  { value: 5, label: "Пʼятниця" },
  { value: 6, label: "Субота" },
  { value: 7, label: "Неділя" },
] as const;

const PROGRAM_GROUPS = [
  "Груди",
  "Руки",
  "Ноги",
  "Прес",
  "Спина",
  "Фул баді",
  "Кардіо",
  "Йога",
] as const;

type ProgramGroup = (typeof PROGRAM_GROUPS)[number];

type LibraryProgram = {
  id: number;
  name: string;
  group: string;
  image: string | null;
};

type ScheduleTarget = {
  id: number;
  name: string;
  days: number[];
};

function isProgramGroup(value: string | null): value is ProgramGroup {
  return PROGRAM_GROUPS.some((group) => group === value);
}

export default function ProgramsLibraryPage() {
  const { user } = useSession();
  const [searchParams] = useSearchParams();
  const requestedGroup = searchParams.get("group");
  const [activeGroup, setActiveGroup] = useState<ProgramGroup>(
    isProgramGroup(requestedGroup) ? requestedGroup : "Груди",
  );
  const [programs, setPrograms] = useState<LibraryProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectError, setSelectError] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<number | null>(null);
  const [schedule, setSchedule] = useState<ScheduleTarget | null>(null);
  const [weekdayByDay, setWeekdayByDay] = useState<Record<number, number>>({});
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/programs/library");
        if (!response.ok) {
          throw new Error("Не вдалося завантажити програми");
        }
        const data = (await response.json()) as LibraryProgram[];
        if (!cancelled) {
          setPrograms(data);
        }
      } catch {
        if (!cancelled) {
          setError("Немає зв'язку з сервером або бібліотека недоступна.");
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
  }, []);

  const visible = programs.filter((program) => program.group === activeGroup);

  function closeSchedule() {
    if (saving) {
      return;
    }
    setSchedule(null);
    setScheduleError(null);
    setWeekdayByDay({});
  }

  async function openSchedule(program: LibraryProgram) {
    setSelectError(null);
    setSelectingId(program.id);
    try {
      const response = await fetch(`/api/programs/${program.id}`);
      if (!response.ok) {
        throw new Error("Не вдалося відкрити програму");
      }
      const data = (await response.json()) as { workouts: { day: number }[] };
      const days = [...new Set(data.workouts.map((workout) => workout.day))].sort(
        (left, right) => left - right,
      );
      setWeekdayByDay({});
      setScheduleError(null);
      setSchedule({ id: program.id, name: program.name, days });
    } catch {
      setSelectError("Не вдалося відкрити дні програми");
    } finally {
      setSelectingId(null);
    }
  }

  async function saveSchedule() {
    if (!schedule) {
      return;
    }
    if (schedule.days.some((day) => weekdayByDay[day] === undefined)) {
      setScheduleError("Вкажи день тижня для кожного дня програми");
      return;
    }

    setScheduleError(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/programs/${schedule.id}/select`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekdays: schedule.days.map((day) => ({ day, weekday: weekdayByDay[day] })),
        }),
      });
      if (response.status === 204) {
        navigate("/home");
        return;
      }
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      setScheduleError(payload?.message ?? "Не вдалося обрати програму");
    } catch {
      setScheduleError("Немає зв'язку з сервером. Перевірте, що бекенд запущений.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="programs-library rails--both">
      <AppHeader />
      <Link className="programs-library__back" to="/home">
        ← На головну
      </Link>
      <h1>Готові програми</h1>
      <p className="programs-library__lead">
        Обери групу, а нижче зʼявляться програми для неї.
      </p>

      <nav className="programs-library__groups" aria-label="Групи програм">
        <ul className="programs-library__group-list">
          {PROGRAM_GROUPS.map((group) => (
            <li key={group}>
              <button
                type="button"
                className={
                  group === activeGroup
                    ? "programs-library__group is-active"
                    : "programs-library__group"
                }
                onClick={() => setActiveGroup(group)}
              >
                {group}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section
        className="programs-library__programs"
        aria-label={`Програми: ${activeGroup}`}
      >
        {selectError ? <p className="programs-library__empty">{selectError}</p> : null}
        {loading ? (
          <p className="programs-library__empty">Завантаження…</p>
        ) : error ? (
          <p className="programs-library__empty">{error}</p>
        ) : visible.length > 0 ? (
          <div className="programs-library__grid">
            {visible.map((program) => (
              <ProgramCard
                key={program.id}
                id={program.id}
                name={program.name}
                image={program.image}
                editTo={user?.role === "admin" ? `/programs/library/${program.id}/edit` : undefined}
                disabled={selectingId !== null || schedule !== null || saving}
                busy={selectingId === program.id}
                onSelect={user?.role === "admin" ? undefined : () => void openSchedule(program)}
              />
            ))}
          </div>
        ) : (
          <p className="programs-library__empty">
            У цій групі поки немає програм.
          </p>
        )}
      </section>

      <Modal
        open={schedule !== null}
        onClose={closeSchedule}
        title="Дні тижня"
        primaryAction={{
          label: saving ? "Зберігаємо…" : "Поставити",
          onClick: () => void saveSchedule(),
        }}
        secondaryAction={{
          label: "Скасувати",
          onClick: closeSchedule,
        }}
      >
        <p>
          {schedule
            ? `«${schedule.name}»: обери день тижня для кожного дня. Дати порахуються на чотири тижні.`
            : null}
        </p>
        <div className="schedule">
          {schedule?.days.map((day) => (
            <label key={day}>
              День {day}
              <select
                value={weekdayByDay[day] ?? ""}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setWeekdayByDay((current) => {
                    const next = { ...current };
                    if (!Number.isInteger(value) || value < 1) {
                      delete next[day];
                      return next;
                    }
                    next[day] = value;
                    return next;
                  });
                }}
              >
                <option value="">Оберіть</option>
                {WEEKDAYS.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                    disabled={Object.entries(weekdayByDay).some(
                      ([programDay, weekday]) =>
                        Number(programDay) !== day && weekday === item.value,
                    )}
                  >
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {scheduleError ? <p className="schedule__error">{scheduleError}</p> : null}
      </Modal>
    </main>
  );
}
