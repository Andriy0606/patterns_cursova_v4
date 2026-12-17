import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./session-calendar.css";

export type SessionLoad = {
  exerciseId: number;
  name: string;
  repetitions: number;
  load: number | null;
};

export type CalendarSession = {
  id: number;
  date: string;
  day: number;
  programId: number;
  programName: string;
  state: "planned" | "missed" | "inProgress" | "completed";
  calories: number | null;
  loads: SessionLoad[];
  awards: { name: string }[];
  challenges: { name: string; progress: number; goal: number }[];
  bodyWeight: number | null;
};

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

const SESSION_STATE: Record<CalendarSession["state"], string> = {
  planned: "Заплановане",
  missed: "Пропущене",
  inProgress: "Йде",
  completed: "Завершене",
};

type SessionCalendarProps = {
  sessions: CalendarSession[];
  busyId: number | null;
  busyAction: "start" | "finish" | "record" | "weight" | null;
  actionError: { id: number; message: string } | null;
  onStart: (session: CalendarSession) => void;
  onFinish: (session: CalendarSession) => void;
  onRecord: (session: CalendarSession, exerciseId: number, load: number) => Promise<boolean>;
  onWeigh: (session: CalendarSession, weight: number) => Promise<boolean>;
};

function toIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseIso(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function monthCells(month: Date): Date[] {
  const first = monthStart(month);
  const weekday = first.getDay();
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
  });
}

function initialDay(sessions: CalendarSession[]): string {
  const today = toIso(new Date());
  if (sessions.some((session) => session.date === today)) {
    return today;
  }
  const upcoming = sessions
    .map((session) => session.date)
    .sort()
    .find((date) => date >= today);
  return upcoming ?? today;
}

export default function SessionCalendar({
  sessions,
  busyId,
  busyAction,
  actionError,
  onStart,
  onFinish,
  onRecord,
  onWeigh,
}: SessionCalendarProps) {
  const [selected, setSelected] = useState(() => initialDay(sessions));
  const [visibleMonth, setVisibleMonth] = useState(() => monthStart(parseIso(selected)));

  const datesWithSessions = new Set(sessions.map((session) => session.date));
  const cells = monthCells(visibleMonth);
  const today = toIso(new Date());
  const daySessions = sessions
    .filter((session) => session.date === selected)
    .sort((left, right) => left.day - right.day);
  const monthLabel = visibleMonth.toLocaleDateString("uk-UA", {
    month: "long",
    year: "numeric",
  });

  function showMonth(month: Date) {
    const prefix = toIso(month).slice(0, 7);
    const inMonth = sessions
      .map((session) => session.date)
      .filter((date) => date.startsWith(prefix))
      .sort();
    setVisibleMonth(month);
    setSelected(inMonth[0] ?? toIso(month));
  }

  function chooseDay(date: Date) {
    setSelected(toIso(date));
    setVisibleMonth(monthStart(date));
  }

  return (
    <div className="session-calendar">
      <div className="session-calendar__month">
        <div className="session-calendar__head">
          <h3 className="session-calendar__title">{monthLabel}</h3>
          <div className="session-calendar__nav">
            <button
              type="button"
              aria-label="Попередній місяць"
              onClick={() =>
                showMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))
              }
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Наступний місяць"
              onClick={() =>
                showMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))
              }
            >
              ›
            </button>
          </div>
        </div>

        <div className="session-calendar__weekdays">
          {WEEKDAYS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>

        <div className="session-calendar__grid">
          {cells.map((date) => {
            const iso = toIso(date);
            const outside = date.getMonth() !== visibleMonth.getMonth();
            const hasSession = datesWithSessions.has(iso);
            const isSelected = iso === selected;
            return (
              <button
                key={iso}
                type="button"
                className={[
                  "session-calendar__day",
                  outside ? "is-outside" : "",
                  isSelected ? "is-selected" : "",
                  iso === today ? "is-today" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-pressed={isSelected}
                aria-label={date.toLocaleDateString("uk-UA", {
                  day: "numeric",
                  month: "long",
                })}
                onClick={() => chooseDay(date)}
              >
                <span className="session-calendar__number">{date.getDate()}</span>
                <span
                  className={
                    hasSession ? "session-calendar__dot" : "session-calendar__dot-slot"
                  }
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="session-calendar__aside">
        <p className="session-calendar__picked">
          {parseIso(selected).toLocaleDateString("uk-UA", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
        {daySessions.length > 0 ? (
          <ul className="session-calendar__list">
            {daySessions.map((session) => (
              <li key={session.id} className="session-calendar__item">
                <div className="session-calendar__item-head">
                  <Link to={`/programs/${session.programId}`}>{session.programName}</Link>
                  <span>{SESSION_STATE[session.state]}</span>
                </div>
                <p>День {session.day}</p>
                {session.state === "completed" && session.calories !== null ? (
                  <p>{session.calories} ккал</p>
                ) : null}
                {session.state === "completed" &&
                (session.awards.length > 0 || session.challenges.length > 0) ? (
                  <ul className="session-calendar__loads">
                    {session.awards.map((award) => (
                      <li key={`award-${award.name}`}>Досягнення: {award.name}</li>
                    ))}
                    {session.challenges.map((challenge) => (
                      <li key={`challenge-${challenge.name}`}>
                        {challenge.name}: {challenge.progress} з {challenge.goal}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {session.state === "completed" && session.loads.some((item) => item.load !== null) ? (
                  <ul className="session-calendar__loads">
                    {session.loads
                      .filter((item) => item.load !== null)
                      .map((item) => (
                        <li key={item.exerciseId}>
                          {item.name} · {item.load} кг
                        </li>
                      ))}
                  </ul>
                ) : null}
                {session.state === "planned" || session.state === "missed" ? (
                  <button
                    type="button"
                    className="btn session-calendar__start"
                    disabled={busyId !== null}
                    onClick={() => onStart(session)}
                  >
                    {busyId === session.id && busyAction === "start" ? "Починаємо…" : "Почати"}
                  </button>
                ) : null}
                {session.state === "inProgress" ? (
                  <InProgressWorkout
                    session={session}
                    busy={busyId !== null}
                    finishLabel={
                      busyId === session.id && busyAction === "finish" ? "Завершуємо…" : "Завершити"
                    }
                    onWeigh={(weight) => onWeigh(session, weight)}
                    onRecord={(exerciseId, load) => onRecord(session, exerciseId, load)}
                    onFinish={() => onFinish(session)}
                  />
                ) : null}
                {actionError?.id === session.id ? (
                  <p className="session-calendar__error">{actionError.message}</p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="session-calendar__empty">У цей день занять немає.</p>
        )}
      </div>
    </div>
  );
}

function InProgressWorkout({
  session,
  busy,
  finishLabel,
  onWeigh,
  onRecord,
  onFinish,
}: {
  session: CalendarSession;
  busy: boolean;
  finishLabel: string;
  onWeigh: (weight: number) => Promise<boolean>;
  onRecord: (exerciseId: number, load: number) => Promise<boolean>;
  onFinish: () => void;
}) {
  const [weighed, setWeighed] = useState(false);
  const [value, setValue] = useState(() => (session.bodyWeight != null ? String(session.bodyWeight) : ""));
  const [hint, setHint] = useState<string | null>(null);

  if (!weighed) {
    async function saveBody() {
      const weight = Number(value);
      if (value.trim() === "" || !Number.isFinite(weight) || weight <= 0) {
        setHint("Вкажи вагу тіла");
        return;
      }
      setHint(null);
      const saved = await onWeigh(weight);
      if (saved) {
        setWeighed(true);
      }
    }

    return (
      <div className="session-calendar__load">
        <label>
          Вага тіла, кг
          <input
            type="number"
            min={1}
            step={0.1}
            value={value}
            disabled={busy}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <div className="session-calendar__load-actions">
          <button type="button" className="btn" disabled={busy} onClick={() => void saveBody()}>
            Далі
          </button>
        </div>
        {hint ? <p className="session-calendar__error">{hint}</p> : null}
      </div>
    );
  }

  if (session.loads.length > 0) {
    return (
      <SessionLoadStep
        session={session}
        busy={busy}
        onRecord={onRecord}
        onFinish={session.loads.every((item) => item.load !== null) ? onFinish : null}
        finishLabel={finishLabel}
      />
    );
  }

  return (
    <button type="button" className="btn session-calendar__start" disabled={busy} onClick={onFinish}>
      {finishLabel}
    </button>
  );
}

function openStep(loads: SessionLoad[]): number {
  const index = loads.findIndex((item) => item.load === null);
  return index === -1 ? 0 : index;
}

function SessionLoadStep({
  session,
  busy,
  onRecord,
  onFinish,
  finishLabel,
}: {
  session: CalendarSession;
  busy: boolean;
  onRecord: (exerciseId: number, load: number) => Promise<boolean>;
  onFinish: (() => void) | null;
  finishLabel: string;
}) {
  const [step, setStep] = useState(() => openStep(session.loads));
  const current = session.loads[Math.min(step, session.loads.length - 1)];
  const [value, setValue] = useState(() => (current?.load != null ? String(current.load) : ""));
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    setValue(current?.load != null ? String(current.load) : "");
    setHint(null);
  }, [step, current?.exerciseId, current?.load]);

  if (!current) {
    return null;
  }

  async function save() {
    const load = Number(value);
    if (value.trim() === "" || !Number.isFinite(load) || load <= 0) {
      setHint("Вкажи вагу снаряда");
      return;
    }
    setHint(null);
    const saved = await onRecord(current.exerciseId, load);
    if (saved && step < session.loads.length - 1) {
      setStep(step + 1);
    }
  }

  return (
    <div className="session-calendar__load">
      <p>
        {step + 1} з {session.loads.length}
      </p>
      <p className="session-calendar__exercise">{current.name}</p>
      <p>{current.repetitions} повт.</p>
      <label>
        Вага, кг
        <input
          type="number"
          min={0.5}
          step={0.5}
          value={value}
          disabled={busy}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <div className="session-calendar__load-actions">
        {step > 0 ? (
          <button
            type="button"
            className="btn btn--ghost"
            disabled={busy}
            onClick={() => setStep(step - 1)}
          >
            Назад
          </button>
        ) : null}
        <button type="button" className="btn" disabled={busy} onClick={() => void save()}>
          Далі
        </button>
        {onFinish ? (
          <button type="button" className="btn" disabled={busy} onClick={onFinish}>
            {finishLabel}
          </button>
        ) : null}
      </div>
      {hint ? <p className="session-calendar__error">{hint}</p> : null}
    </div>
  );
}
