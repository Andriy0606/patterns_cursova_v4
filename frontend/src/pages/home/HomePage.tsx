import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import Modal from "../../components/modal/Modal.tsx";
import ProgressSection from "./progress/ProgressSection.tsx";
import SessionCalendar, { type CalendarSession } from "./session-calendar/SessionCalendar.tsx";
import "./home.css";

function todayIso(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type MyProgram = {
  id: number;
  name: string;
  group: string;
  image: string | null;
  individual: boolean;
};

export default function HomePage() {
  const [programs, setPrograms] = useState<MyProgram[] | null>(null);
  const [programsError, setProgramsError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<CalendarSession[] | null>(null);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [noProgramOpen, setNoProgramOpen] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState<"start" | "finish" | "record" | "weight" | null>(null);
  const [actionError, setActionError] = useState<{ id: number; message: string } | null>(null);
  const [confirmProgram, setConfirmProgram] = useState<MyProgram | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [reminderDismissed, setReminderDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadPrograms() {
      try {
        const [programsResponse, sessionsResponse] = await Promise.all([
          fetch("/api/programs/mine"),
          fetch("/api/sessions"),
        ]);
        if (!programsResponse.ok) {
          throw new Error("Не вдалося завантажити програми");
        }
        const data = (await programsResponse.json()) as MyProgram[];
        if (cancelled) {
          return;
        }
        setPrograms(data);
        if (data.length === 0) {
          setNoProgramOpen(true);
        }
        if (sessionsResponse.ok) {
          setSessions((await sessionsResponse.json()) as CalendarSession[]);
        } else if (!cancelled) {
          setSessionsError("Не вдалося завантажити заняття");
        }
      } catch {
        if (!cancelled) {
          setProgramsError("Не вдалося завантажити програми");
          setSessionsError("Не вдалося завантажити заняття");
        }
      }
    }

    void loadPrograms();
    return () => {
      cancelled = true;
    };
  }, []);

  async function changeSession(session: CalendarSession, action: "start" | "finish") {
    setActionError(null);
    setBusyId(session.id);
    setBusyAction(action);
    try {
      const response = await fetch(`/api/sessions/${session.id}/${action}`, { method: "POST" });
      if (response.ok) {
        const updated = (await response.json()) as CalendarSession;
        setSessions((current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)) ?? current,
        );
        return;
      }
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      setActionError({
        id: session.id,
        message:
          payload?.message ??
          (action === "start" ? "Не вдалося почати заняття" : "Не вдалося завершити заняття"),
      });
    } catch {
      setActionError({
        id: session.id,
        message: "Немає зв'язку з сервером. Перевірте, що бекенд запущений.",
      });
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  async function recordWeight(session: CalendarSession, weight: number) {
    setActionError(null);
    setBusyId(session.id);
    setBusyAction("weight");
    try {
      const response = await fetch(`/api/sessions/${session.id}/weight`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weight }),
      });
      if (response.ok) {
        const updated = (await response.json()) as CalendarSession;
        setSessions((current) =>
          current?.map((item) => {
            if (item.id === updated.id) {
              return updated;
            }
            if (item.date === updated.date) {
              return { ...item, bodyWeight: updated.bodyWeight };
            }
            return item;
          }) ?? current,
        );
        return true;
      }
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      setActionError({
        id: session.id,
        message: payload?.message ?? "Не вдалося записати вагу тіла",
      });
      return false;
    } catch {
      setActionError({
        id: session.id,
        message: "Немає зв'язку з сервером. Перевірте, що бекенд запущений.",
      });
      return false;
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  async function recordLoad(session: CalendarSession, exerciseId: number, load: number) {
    setActionError(null);
    setBusyId(session.id);
    setBusyAction("record");
    try {
      const response = await fetch(`/api/sessions/${session.id}/record`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId, load }),
      });
      if (response.ok) {
        const updated = (await response.json()) as CalendarSession;
        setSessions((current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)) ?? current,
        );
        return true;
      }
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      setActionError({
        id: session.id,
        message: payload?.message ?? "Не вдалося записати вагу",
      });
      return false;
    } catch {
      setActionError({
        id: session.id,
        message: "Немає зв'язку з сервером. Перевірте, що бекенд запущений.",
      });
      return false;
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  function askRemove(program: MyProgram) {
    setRemoveError(null);
    setConfirmProgram(program);
  }

  async function removeProgram(program: MyProgram) {
    setRemoveError(null);
    setRemovingId(program.id);
    try {
      const response = await fetch(`/api/programs/${program.id}`, { method: "DELETE" });
      if (response.status === 204) {
        setPrograms((current) => current?.filter((item) => item.id !== program.id) ?? current);
        setSessions((current) => current?.filter((item) => item.programId !== program.id) ?? current);
        setConfirmProgram(null);
        return;
      }
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      setRemoveError(payload?.message ?? "Не вдалося прибрати програму");
    } catch {
      setRemoveError("Немає зв'язку з сервером. Перевірте, що бекенд запущений.");
    } finally {
      setRemovingId(null);
    }
  }

  const today = todayIso();
  const todaySessions =
    sessions?.filter((session) => session.date === today && session.state !== "completed") ?? [];

  return (
    <main className="home">
      <AppHeader />

      <h1>Твій простір</h1>
      <p className="home__lead">
        Прогрес, найближчі заняття та твої програми. Скласти індивідуальну або
        обрати готову можна з окремих екранів.
      </p>

      <section className="home__section">
        <h2>Найближчі заняття</h2>
        <p className="home__hint">Заплановані тренування на найближчі чотири тижні.</p>
        {sessionsError ? <p className="home__empty">{sessionsError}</p> : null}
        {sessions === null && !sessionsError ? (
          <p className="home__empty">Завантаження…</p>
        ) : null}
        {sessions ? (
          <SessionCalendar
            sessions={sessions}
            busyId={busyId}
            busyAction={busyAction}
            actionError={actionError}
            onStart={(session) => void changeSession(session, "start")}
            onFinish={(session) => void changeSession(session, "finish")}
            onRecord={recordLoad}
            onWeigh={recordWeight}
          />
        ) : null}
      </section>

      <section className="home__section">
        <h2>Мої програми</h2>
        <p className="home__hint">Індивідуальні та обрані з бібліотеки.</p>
        {programsError ? <p className="home__empty">{programsError}</p> : null}
        {programs === null && !programsError ? (
          <p className="home__empty">Завантаження…</p>
        ) : null}
        {programs && programs.length === 0 ? (
          <p className="home__empty">Програм ще немає.</p>
        ) : null}
        {removeError ? <p className="home__empty">{removeError}</p> : null}
        {programs && programs.length > 0 ? (
          <ul className="home__programs">
            {programs.map((program) => (
              <li key={program.id}>
                <div className="home__program">
                  <Link to={`/programs/${program.id}`}>{program.name}</Link>
                  <span>{program.group}</span>
                </div>
                <button
                  type="button"
                  className="btn btn--danger home__program-remove"
                  disabled={removingId === program.id}
                  onClick={() => askRemove(program)}
                >
                  Прибрати
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <ProgressSection />

      <section className="home__section">
        <h2>Обери програму</h2>
        <p className="home__hint">Готова з бібліотеки або зібрана під себе.</p>
        <div className="home__cards home__cards--pair">
          <Link className="home__card" to="/programs/library">
            <img className="home__card-image" src="/home-card/library.jpg" alt="" />
            <span className="home__card-shade" aria-hidden="true" />
            <span className="home__card-copy">
              <span className="home__card-title">Бібліотека програм</span>
              <span className="home__card-text">Обери готову програму за групою м’язів.</span>
            </span>
          </Link>
          <Link className="home__card" to="/programs/new">
            <img className="home__card-image" src="/home-card/individual.jpg" alt="" />
            <span className="home__card-shade" aria-hidden="true" />
            <span className="home__card-copy">
              <span className="home__card-title">Індивідуальна програма</span>
              <span className="home__card-text">Збери власні дні, вправи і розклад.</span>
            </span>
          </Link>
        </div>
      </section>

      <section className="home__section">
        <h2>Челенджі</h2>
        <p className="home__hint">Цілі на період і прогрес за завершеними заняттями.</p>
        <div className="home__cards">
          <Link className="home__card home__card--wide" to="/challenges">
            <img className="home__card-image" src="/home-card/challenges.jpg" alt="" />
            <span className="home__card-shade" aria-hidden="true" />
            <span className="home__card-copy">
              <span className="home__card-title">Мої челенджі</span>
              <span className="home__card-text">Дивись прогрес і рухайся до цілі.</span>
            </span>
          </Link>
        </div>
      </section>

      <section className="home__section">
        <h2>Досягнення</h2>
        <p className="home__hint">Відзнаки за кількість завершених занять.</p>
        <div className="home__cards">
          <Link className="home__card home__card--wide" to="/achievements">
            <img className="home__card-image" src="/home-card/achievements.jpg" alt="" />
            <span className="home__card-shade" aria-hidden="true" />
            <span className="home__card-copy">
              <span className="home__card-title">Мої досягнення</span>
              <span className="home__card-text">Отримані значки і ті, що ще попереду.</span>
            </span>
          </Link>
        </div>
      </section>

      <section className="home__section">
        <h2>Рейтинг з друзями</h2>
        <p className="home__hint">Порівняй завершені заняття за обраний період.</p>
        <div className="home__cards">
          <Link className="home__card home__card--wide" to="/friends">
            <img className="home__card-image" src="/home-card/friends.jpg" alt="" />
            <span className="home__card-shade" aria-hidden="true" />
            <span className="home__card-copy">
              <span className="home__card-title">Рейтинг</span>
              <span className="home__card-text">Додай друзів і змагайся за активністю.</span>
            </span>
          </Link>
        </div>
      </section>

      <Modal
        open={confirmProgram !== null}
        onClose={() => {
          if (removingId === null) {
            setConfirmProgram(null);
          }
        }}
        title="Прибрати програму"
        primaryAction={{
          label: removingId !== null ? "Прибираємо…" : "Прибрати",
          danger: true,
          onClick: () => {
            if (confirmProgram) {
              void removeProgram(confirmProgram);
            }
          },
        }}
        secondaryAction={{
          label: "Скасувати",
          onClick: () => setConfirmProgram(null),
        }}
      >
        <p>
          {confirmProgram
            ? `Прибрати «${confirmProgram.name}»? Увесь прогрес цієї програми буде стерто.`
            : null}
        </p>
      </Modal>

      <Modal
        open={todaySessions.length > 0 && !reminderDismissed}
        onClose={() => setReminderDismissed(true)}
        title="Сьогодні тренування"
        primaryAction={{
          label: "Добре",
          onClick: () => setReminderDismissed(true),
        }}
      >
        <ul className="home__reminder">
          {todaySessions.map((session) => (
            <li key={session.id}>
              {session.programName}, день {session.day}
            </li>
          ))}
        </ul>
      </Modal>

      <Modal
        open={noProgramOpen}
        onClose={() => setNoProgramOpen(false)}
        title="Почни з програми"
        primaryAction={{
          label: "Скласти індивідуальну",
          to: "/programs/new",
        }}
        secondaryAction={{
          label: "Бібліотека програм",
          to: "/programs/library",
        }}
      >
        <p>
          У тебе ще немає програми тренувань. Склади індивідуальну або обери
          готову з бібліотеки.
        </p>
      </Modal>
    </main>
  );
}
