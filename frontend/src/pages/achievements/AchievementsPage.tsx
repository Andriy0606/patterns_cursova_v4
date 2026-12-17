import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import Modal from "../../components/modal/Modal.tsx";
import { useSession } from "../../lib/session.tsx";
import "./achievements.css";

type Achievement = {
  id: number;
  name: string;
  rule: number;
};

type MyAchievement = Achievement & { awarded: string | null; progress: number };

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

export default function AchievementsPage() {
  const { user } = useSession();
  if (user?.role === "admin") {
    return <AdminAchievements />;
  }
  return <ClientAchievements />;
}

function AdminAchievements() {
  const [achievements, setAchievements] = useState<Achievement[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [rule, setRule] = useState("1");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName("");
    setRule("1");
    setFormError(null);
  }

  function openEdit(achievement: Achievement) {
    setEditingId(achievement.id);
    setName(achievement.name);
    setRule(String(achievement.rule));
    setFormError(null);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/achievements");
        const payload = (await response.json().catch(() => null)) as Achievement[] | { message?: string } | null;
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error(messageFrom(Array.isArray(payload) ? null : payload, "Не вдалося завантажити досягнення"));
        }
        if (!cancelled) {
          setAchievements(payload);
        }
      } catch (caught) {
        if (!cancelled) {
          setLoadError(caught instanceof Error ? caught.message : "Не вдалося завантажити досягнення");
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
    const parsedRule = Number(rule);
    if (name.trim() === "") {
      setFormError("Вкажи назву");
      return;
    }
    if (!Number.isInteger(parsedRule) || parsedRule < 1) {
      setFormError("Правило має бути цілим числом більшим за нуль");
      return;
    }

    setPending(true);
    setFormError(null);
    const body = { name: name.trim(), rule: parsedRule };
    try {
      const response = await fetch(
        editingId === null ? "/api/achievements" : `/api/achievements/${editingId}`,
        {
          method: editingId === null ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload = (await response.json().catch(() => null)) as Achievement | { message?: string } | null;
      if (!response.ok || !payload || !("id" in payload)) {
        throw new Error(
          messageFrom(
            payload && "message" in payload ? payload : null,
            editingId === null ? "Не вдалося додати досягнення" : "Не вдалося зберегти досягнення",
          ),
        );
      }
      setAchievements((current) => {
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
            ? "Не вдалося додати досягнення"
            : "Не вдалося зберегти досягнення",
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
      const response = await fetch(`/api/achievements/${removingId}`, { method: "DELETE" });
      const payload = (await response.json().catch(() => null)) as { id?: number; message?: string } | null;
      if (!response.ok || !payload || payload.id !== removingId) {
        throw new Error(messageFrom(payload, "Не вдалося видалити досягнення"));
      }
      setAchievements((current) => (current ?? []).filter((item) => item.id !== removingId));
      if (editingId === removingId) {
        resetForm();
      }
      setRemovingId(null);
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : "Не вдалося видалити досягнення");
    } finally {
      setPending(false);
    }
  }

  const removing = achievements?.find((item) => item.id === removingId) ?? null;

  return (
    <main className="achievements">
      <AppHeader />
      <Link className="achievements__back" to="/home">
        До звітів
      </Link>
      <h1>Досягнення</h1>
      <p className="achievements__lead">
        Назва і скільки завершених занять потрібно. Хто вже виконав правило — отримає досягнення одразу.
      </p>
      <form className="achievements__form" onSubmit={(event) => void handleSubmit(event)}>
        <h2 className="achievements__form-title achievements__wide">
          {editingId === null ? "Нове досягнення" : "Змінити досягнення"}
        </h2>
        <label className="achievements__wide">
          Назва
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Занять
          <input type="number" min={1} step={1} value={rule} onChange={(event) => setRule(event.target.value)} />
        </label>
        {formError ? <p className="achievements__error achievements__wide">{formError}</p> : null}
        <div className="achievements__actions achievements__wide">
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
      {loadError ? <p className="achievements__error">{loadError}</p> : null}
      {achievements === null && !loadError ? <p className="achievements__empty">Завантаження…</p> : null}
      {achievements && achievements.length === 0 ? (
        <p className="achievements__empty">Досягнень ще немає.</p>
      ) : null}
      {achievements && achievements.length > 0 ? (
        <ul className="achievements__list">
          {achievements.map((achievement) => (
            <li key={achievement.id} className={editingId === achievement.id ? "is-editing" : undefined}>
              <div className="achievements__admin-text">
                <p className="achievements__name">{achievement.name}</p>
                <p className="achievements__meta">
                  {achievement.rule} {countWord(achievement.rule, "заняття", "заняття", "занять")}
                </p>
              </div>
              <div className="achievements__admin-actions">
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => openEdit(achievement)}
                  disabled={pending}
                >
                  Змінити
                </button>
                <button
                  className="btn btn--danger"
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setRemovingId(achievement.id);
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
        title="Прибрати досягнення"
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
            ? `Прибрати «${removing.name}»? Увесь прогрес за цим досягненням буде скасовано.`
            : "Прибрати це досягнення? Увесь прогрес буде скасовано."}
        </p>
        {deleteError ? <p className="achievements__error">{deleteError}</p> : null}
      </Modal>
    </main>
  );
}

function ClientAchievements() {
  const [achievements, setAchievements] = useState<MyAchievement[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/achievements/mine");
        const payload = (await response.json().catch(() => null)) as MyAchievement[] | { message?: string } | null;
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error(messageFrom(Array.isArray(payload) ? null : payload, "Не вдалося завантажити досягнення"));
        }
        if (!cancelled) {
          setAchievements(payload);
        }
      } catch (caught) {
        if (!cancelled) {
          setLoadError(caught instanceof Error ? caught.message : "Не вдалося завантажити досягнення");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const awarded = achievements?.filter((item) => item.awarded !== null) ?? [];
  const open = achievements?.filter((item) => item.awarded === null) ?? [];

  return (
    <main className="achievements">
      <AppHeader />
      <Link className="achievements__back" to="/home">
        На головну
      </Link>
      <h1>Досягнення</h1>
      <p className="achievements__lead">Отримані після завершених занять і ті, що ще попереду.</p>
      {loadError ? <p className="achievements__error">{loadError}</p> : null}
      {achievements === null && !loadError ? <p className="achievements__empty">Завантаження…</p> : null}
      {achievements && achievements.length === 0 ? (
        <p className="achievements__empty">Досягнень ще немає.</p>
      ) : null}
      {awarded.length > 0 ? (
        <section className="achievements__section">
          <h2>Отримані</h2>
          <ul className="achievements__list">
            {awarded.map((achievement) => (
              <li key={achievement.id} className="achievements__card achievements__card--done">
                <div className="achievements__card-top">
                  <p className="achievements__name">{achievement.name}</p>
                  <span className="achievements__badge" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="28" height="28" focusable="false">
                      <path
                        fill="currentColor"
                        d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.8 7.2 17l.9-5.4L4.2 7.7l5.4-.8L12 2z"
                      />
                    </svg>
                  </span>
                </div>
                <p className="achievements__meta">
                  {formatDay(achievement.awarded!)}
                  {" · "}
                  {achievement.rule} {countWord(achievement.rule, "заняття", "заняття", "занять")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {open.length > 0 ? (
        <section className="achievements__section">
          <h2>Ще попереду</h2>
          <ul className="achievements__list">
            {open.map((achievement) => {
              const ratio = Math.min(1, achievement.progress / achievement.rule);
              return (
                <li key={achievement.id} className="achievements__card">
                  <div className="achievements__card-top">
                    <p className="achievements__name">{achievement.name}</p>
                    <p className="achievements__score">
                      {achievement.progress}
                      <span className="achievements__score-goal"> / {achievement.rule}</span>
                    </p>
                  </div>
                  <div
                    className="achievements__track"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={achievement.rule}
                    aria-valuenow={achievement.progress}
                    aria-label={`${achievement.progress} з ${achievement.rule}`}
                  >
                    <div className="achievements__track-rail">
                      <div className="achievements__track-fill" style={{ width: `${ratio * 100}%` }} />
                    </div>
                  </div>
                  <p className="achievements__meta">
                    Потрібно {achievement.rule} {countWord(achievement.rule, "заняття", "заняття", "занять")}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
