import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import Modal from "../../components/modal/Modal.tsx";
import { useSession } from "../../lib/session.tsx";
import "./challenges.css";

type Challenge = {
  id: number;
  name: string;
  goal: number;
  start: string;
  end: string;
};

type MyChallenge = Challenge & { progress: number };

function formatDay(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}.${month}.${year}`;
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

function messageFrom(payload: { message?: string } | null, fallback: string): string {
  const message = payload?.message;
  return message && !message.includes("must ") ? message : fallback;
}

export default function ChallengesPage() {
  const { user } = useSession();
  if (user?.role === "admin") {
    return <AdminChallenges />;
  }
  return <ClientChallenges />;
}

function AdminChallenges() {
  const [challenges, setChallenges] = useState<Challenge[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("5");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName("");
    setGoal("5");
    setStart("");
    setEnd("");
    setFormError(null);
  }

  function openEdit(challenge: Challenge) {
    setEditingId(challenge.id);
    setName(challenge.name);
    setGoal(String(challenge.goal));
    setStart(challenge.start);
    setEnd(challenge.end);
    setFormError(null);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/challenges");
        const payload = (await response.json().catch(() => null)) as Challenge[] | { message?: string } | null;
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error(messageFrom(Array.isArray(payload) ? null : payload, "Не вдалося завантажити челенджі"));
        }
        if (!cancelled) {
          setChallenges(payload);
        }
      } catch (caught) {
        if (!cancelled) {
          setLoadError(caught instanceof Error ? caught.message : "Не вдалося завантажити челенджі");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const parsedGoal = Number(goal);
    if (name.trim() === "") {
      setFormError("Вкажи назву");
      return;
    }
    if (!Number.isInteger(parsedGoal) || parsedGoal < 1) {
      setFormError("Ціль має бути цілим числом більшим за нуль");
      return;
    }
    if (start === "") {
      setFormError("Вкажи початок");
      return;
    }
    if (end === "") {
      setFormError("Вкажи кінець");
      return;
    }
    if (end < start) {
      setFormError("Кінець періоду раніше за початок");
      return;
    }

    setPending(true);
    setFormError(null);
    const body = { name: name.trim(), goal: parsedGoal, start, end };
    try {
      const response = await fetch(editingId === null ? "/api/challenges" : `/api/challenges/${editingId}`, {
        method: editingId === null ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => null)) as Challenge | { message?: string } | null;
      if (!response.ok || !payload || !("id" in payload)) {
        throw new Error(
          messageFrom(
            payload && "message" in payload ? payload : null,
            editingId === null ? "Не вдалося додати челендж" : "Не вдалося зберегти челендж",
          ),
        );
      }
      setChallenges((current) => {
        const list = current ?? [];
        if (editingId === null) {
          return [...list, payload];
        }
        return list.map((item) => (item.id === payload.id ? payload : item));
      });
      resetForm();
    } catch (caught) {
      setFormError(
        caught instanceof Error
          ? caught.message
          : editingId === null
            ? "Не вдалося додати челендж"
            : "Не вдалося зберегти челендж",
      );
    } finally {
      setPending(false);
    }
  }

  async function confirmDelete() {
    if (removingId === null || pending) {
      return;
    }
    setPending(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/challenges/${removingId}`, { method: "DELETE" });
      const payload = (await response.json().catch(() => null)) as { id?: number; message?: string } | null;
      if (!response.ok || !payload || payload.id !== removingId) {
        throw new Error(messageFrom(payload, "Не вдалося видалити челендж"));
      }
      setChallenges((current) => (current ?? []).filter((item) => item.id !== removingId));
      if (editingId === removingId) {
        resetForm();
      }
      setRemovingId(null);
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : "Не вдалося видалити челендж");
    } finally {
      setPending(false);
    }
  }

  const removing = challenges?.find((item) => item.id === removingId) ?? null;

  return (
    <main className="challenges">
      <AppHeader />
      <Link className="challenges__back" to="/home">
        До звітів
      </Link>
      <h1>Челенджі</h1>
      <p className="challenges__lead">
        Назва, скільки завершених занять і період. Уже завершені заняття клієнтів у цих датах зарахуються одразу.
      </p>
      <form className="challenges__form" onSubmit={(event) => void handleSubmit(event)}>
        <h2 className="challenges__form-title challenges__wide">
          {editingId === null ? "Новий челендж" : "Змінити челендж"}
        </h2>
        <label className="challenges__wide">
          Назва
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Ціль
          <input type="number" min={1} step={1} value={goal} onChange={(event) => setGoal(event.target.value)} />
        </label>
        <label>
          Початок
          <input type="date" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label>
          Кінець
          <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
        {formError ? <p className="challenges__error challenges__wide">{formError}</p> : null}
        <div className="challenges__actions challenges__wide">
          <button className="btn" type="submit" disabled={pending}>
            {pending
              ? editingId === null
                ? "Додаємо…"
                : "Зберігаємо…"
              : editingId === null
                ? "Додати"
                : "Зберегти"}
          </button>
          {editingId !== null ? (
            <button className="btn btn--ghost" type="button" onClick={resetForm} disabled={pending}>
              Скасувати
            </button>
          ) : null}
        </div>
      </form>
      {loadError ? <p className="challenges__error">{loadError}</p> : null}
      {challenges === null && !loadError ? <p className="challenges__empty">Завантаження…</p> : null}
      {challenges && challenges.length === 0 ? <p className="challenges__empty">Челенджів ще немає.</p> : null}
      {challenges && challenges.length > 0 ? (
        <ul className="challenges__list">
          {challenges.map((challenge) => (
            <li key={challenge.id} className={editingId === challenge.id ? "is-editing" : undefined}>
              <div className="challenges__admin-text">
                <p className="challenges__name">{challenge.name}</p>
                <p className="challenges__meta">
                  {challenge.goal} {countWord(challenge.goal, "заняття", "заняття", "занять")}
                  {" · "}
                  {formatDay(challenge.start)} — {formatDay(challenge.end)}
                </p>
              </div>
              <div className="challenges__admin-actions">
                <button className="btn btn--ghost" type="button" onClick={() => openEdit(challenge)} disabled={pending}>
                  Змінити
                </button>
                <button
                  className="btn btn--danger"
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setRemovingId(challenge.id);
                  }}
                  disabled={pending}
                >
                  Прибрати
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <Modal
        open={removingId !== null}
        onClose={() => {
          if (!pending) {
            setRemovingId(null);
            setDeleteError(null);
          }
        }}
        title="Прибрати челендж"
        primaryAction={{
          label: pending ? "Прибираємо…" : "Прибрати",
          danger: true,
          onClick: () => void confirmDelete(),
        }}
        secondaryAction={{
          label: "Скасувати",
          onClick: () => {
            if (!pending) {
              setRemovingId(null);
              setDeleteError(null);
            }
          },
        }}
      >
        <p>
          {removing
            ? `Прибрати «${removing.name}»? Увесь прогрес за цим челенджем буде скасовано.`
            : "Прибрати цей челендж? Увесь прогрес буде скасовано."}
        </p>
        {deleteError ? <p className="challenges__error">{deleteError}</p> : null}
      </Modal>
    </main>
  );
}

function ClientChallenges() {
  const [challenges, setChallenges] = useState<MyChallenge[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/challenges/mine");
        const payload = (await response.json().catch(() => null)) as MyChallenge[] | { message?: string } | null;
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error(messageFrom(Array.isArray(payload) ? null : payload, "Не вдалося завантажити челенджі"));
        }
        if (!cancelled) {
          setChallenges(payload);
        }
      } catch (caught) {
        if (!cancelled) {
          setLoadError(caught instanceof Error ? caught.message : "Не вдалося завантажити челенджі");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="challenges">
      <AppHeader />
      <Link className="challenges__back" to="/home">
        На головну
      </Link>
      <h1>Челенджі</h1>
      <p className="challenges__lead">Завершені заняття в межах кожного періоду.</p>
      {loadError ? <p className="challenges__error">{loadError}</p> : null}
      {challenges === null && !loadError ? <p className="challenges__empty">Завантаження…</p> : null}
      {challenges && challenges.length === 0 ? <p className="challenges__empty">Челенджів ще немає.</p> : null}
      {challenges && challenges.length > 0 ? (
        <ul className="challenges__list">
          {challenges.map((challenge) => {
            const ratio = Math.min(1, challenge.progress / challenge.goal);
            const done = challenge.progress >= challenge.goal;
            return (
              <li key={challenge.id} className={done ? "challenges__card challenges__card--done" : "challenges__card"}>
                <div className="challenges__card-top">
                  <p className="challenges__name">{challenge.name}</p>
                  <p className="challenges__score">
                    {challenge.progress}
                    <span className="challenges__score-goal"> / {challenge.goal}</span>
                  </p>
                </div>
                <div
                  className="challenges__track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={challenge.goal}
                  aria-valuenow={challenge.progress}
                  aria-label={`${challenge.progress} з ${challenge.goal}`}
                >
                  <div className="challenges__track-rail">
                    <div className="challenges__track-fill" style={{ width: `${ratio * 100}%` }} />
                  </div>
                  <span className={done ? "challenges__cup challenges__cup--lit" : "challenges__cup"} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="52" height="52" focusable="false">
                      <path
                        fill="currentColor"
                        d="M7 3h10v2.2c1.7.4 3 1.9 3 3.8V10h-2.1c-.2 1.9-1.4 3.5-3 4.3V17h2.1v2H7v-2H9.1v-2.7c-1.6-.8-2.8-2.4-3-4.3H4V9c0-1.9 1.3-3.4 3-3.8V3zm0 4.1C6.4 7.4 6 8.1 6 9v.1h1V7.1zm10 0V9.1h1V9c0-.9-.4-1.6-1-1.9zM11.1 17h1.8v-2.2c-.3 0-.6.1-.9.1s-.6 0-.9-.1V17z"
                      />
                    </svg>
                  </span>
                </div>
                <p className="challenges__meta">
                  {formatDay(challenge.start)} — {formatDay(challenge.end)}
                </p>
              </li>
            );
          })}
        </ul>
      ) : null}
    </main>
  );
}
