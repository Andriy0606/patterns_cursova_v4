import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import AppHeader from "../../components/app-header/AppHeader.tsx";
import { useSession } from "../../lib/session.tsx";
import "./friends.css";

type Person = {
  id: number;
  name: string;
};

type RatingRow = {
  id: number;
  name: string;
  rating: number;
  me: boolean;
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

function messageFrom(payload: { message?: string } | null, fallback: string): string {
  const message = payload?.message;
  return message && !message.includes("must ") ? message : fallback;
}

export default function FriendsPage() {
  const { user } = useSession();
  const today = iso(new Date());
  const [from, setFrom] = useState(() => shift(today, -27));
  const [to, setTo] = useState(today);
  const [rating, setRating] = useState<RatingRow[] | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [users, setUsers] = useState<Person[] | null>(null);
  const [friendIds, setFriendIds] = useState<Set<number>>(new Set());
  const [usersError, setUsersError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadFriends() {
      try {
        const response = await fetch("/api/friends");
        const payload = (await response.json().catch(() => null)) as Person[] | { message?: string } | null;
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error(messageFrom(Array.isArray(payload) ? null : payload, "Не вдалося завантажити друзів"));
        }
        if (!cancelled) {
          setFriendIds(new Set(payload.map((item) => item.id)));
        }
      } catch (caught) {
        if (!cancelled) {
          setUsersError(caught instanceof Error ? caught.message : "Не вдалося завантажити друзів");
        }
      }
    }

    void loadFriends();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadRating() {
      setRatingError(null);
      try {
        const response = await fetch(`/api/friends/rating?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
        const payload = (await response.json().catch(() => null)) as RatingRow[] | { message?: string } | null;
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error(messageFrom(Array.isArray(payload) ? null : payload, "Не вдалося завантажити рейтинг"));
        }
        if (!cancelled) {
          setRating(payload);
        }
      } catch (caught) {
        if (!cancelled) {
          setRating(null);
          setRatingError(caught instanceof Error ? caught.message : "Не вдалося завантажити рейтинг");
        }
      }
    }

    void loadRating();
    return () => {
      cancelled = true;
    };
  }, [from, to, friendIds]);

  useEffect(() => {
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(`/api/friends/users?q=${encodeURIComponent(query.trim())}`);
          const payload = (await response.json().catch(() => null)) as Person[] | { message?: string } | null;
          if (!response.ok || !Array.isArray(payload)) {
            throw new Error(
              messageFrom(Array.isArray(payload) ? null : payload, "Не вдалося завантажити користувачів"),
            );
          }
          if (!cancelled) {
            setUsers(payload);
            setUsersError(null);
          }
        } catch (caught) {
          if (!cancelled) {
            setUsers(null);
            setUsersError(caught instanceof Error ? caught.message : "Не вдалося завантажити користувачів");
          }
        }
      })();
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [query]);

  const friendCount = friendIds.size;

  const placeLabel = useMemo(
    () => (index: number) => `${index + 1}`,
    [],
  );

  async function addFriend(person: Person) {
    if (pendingId !== null) {
      return;
    }
    setPendingId(person.id);
    setActionError(null);
    try {
      const response = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: person.id }),
      });
      const payload = (await response.json().catch(() => null)) as Person | { message?: string } | null;
      if (!response.ok || !payload || !("id" in payload)) {
        throw new Error(messageFrom(payload && "message" in payload ? payload : null, "Не вдалося додати друга"));
      }
      setFriendIds((current) => new Set(current).add(person.id));
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Не вдалося додати друга");
    } finally {
      setPendingId(null);
    }
  }

  async function removeFriend(person: Person) {
    if (pendingId !== null) {
      return;
    }
    setPendingId(person.id);
    setActionError(null);
    try {
      const response = await fetch(`/api/friends/${person.id}`, { method: "DELETE" });
      const payload = (await response.json().catch(() => null)) as { id?: number; message?: string } | null;
      if (!response.ok || !payload || payload.id !== person.id) {
        throw new Error(messageFrom(payload, "Не вдалося прибрати друга"));
      }
      setFriendIds((current) => {
        const next = new Set(current);
        next.delete(person.id);
        return next;
      });
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Не вдалося прибрати друга");
    } finally {
      setPendingId(null);
    }
  }

  if (user?.role === "admin") {
    return <Navigate to="/home" replace />;
  }

  return (
    <main className="friends">
      <AppHeader />
      <Link className="friends__back" to="/home">
        На головну
      </Link>
      <h1>Рейтинг з друзями</h1>
      <p className="friends__lead">
        Завершені заняття за період. Додай друзів зі списку користувачів за ПІБ.
      </p>

      <div className="friends__range">
        <label>
          Від
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label>
          До
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
      </div>

      <section className="friends__section">
        <h2>Рейтинг</h2>
        {ratingError ? <p className="friends__error">{ratingError}</p> : null}
        {rating === null && !ratingError ? <p className="friends__empty">Завантаження…</p> : null}
        {rating && rating.length === 0 ? <p className="friends__empty">Поки немає даних.</p> : null}
        {rating && rating.length > 0 ? (
          <ol className="friends__rating">
            {rating.map((row, index) => (
              <li key={row.id} className={row.me ? "is-me" : undefined}>
                <span className="friends__place">{placeLabel(index)}</span>
                <div className="friends__rating-text">
                  <p className="friends__name">
                    {row.name}
                    {row.me ? <span className="friends__you"> ти</span> : null}
                  </p>
                  <p className="friends__meta">
                    {row.rating} {countWord(row.rating, "заняття", "заняття", "занять")}
                  </p>
                </div>
                <p className="friends__score">{row.rating}</p>
              </li>
            ))}
          </ol>
        ) : null}
        {friendCount === 0 && rating && rating.length <= 1 ? (
          <p className="friends__hint">Додай друзів нижче — вони з’являться в рейтингу.</p>
        ) : null}
      </section>

      <section className="friends__section">
        <h2>Користувачі</h2>
        <label className="friends__search">
          Пошук за ПІБ
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ім’я"
            autoComplete="off"
          />
        </label>
        {actionError ? <p className="friends__error">{actionError}</p> : null}
        {usersError ? <p className="friends__error">{usersError}</p> : null}
        {users === null && !usersError ? <p className="friends__empty">Завантаження…</p> : null}
        {users && users.length === 0 ? <p className="friends__empty">Нікого не знайдено.</p> : null}
        {users && users.length > 0 ? (
          <ul className="friends__users">
            {users.map((person) => {
              const isFriend = friendIds.has(person.id);
              return (
                <li key={person.id}>
                  <p className="friends__name">{person.name}</p>
                  {isFriend ? (
                    <button
                      className="btn btn--ghost"
                      type="button"
                      disabled={pendingId !== null}
                      onClick={() => void removeFriend(person)}
                    >
                      {pendingId === person.id ? "Прибираємо…" : "У друзях"}
                    </button>
                  ) : (
                    <button
                      className="btn"
                      type="button"
                      disabled={pendingId !== null}
                      onClick={() => void addFriend(person)}
                    >
                      {pendingId === person.id ? "Додаємо…" : "Додати"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </main>
  );
}
