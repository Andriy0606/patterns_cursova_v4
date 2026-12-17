import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthScreen from "../../components/auth-screen/AuthScreen.tsx";
import { apiErrorMessage } from "../../lib/api-error-message.ts";

export default function ChangePasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const passwordConfirm = String(form.get("passwordConfirm") ?? "");

    if (email === "") {
      setError("Вкажи пошту");
      return;
    }
    if (password.length < 8) {
      setError("Пароль має бути щонайменше 8 символів");
      return;
    }
    if (password !== passwordConfirm) {
      setError("Паролі не збігаються");
      return;
    }

    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, passwordConfirm }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string; code?: string }
        | null;
      if (!response.ok || !payload || payload.ok !== true) {
        setError(apiErrorMessage(response.status, payload, "Не вдалося змінити пароль"));
        return;
      }
      setDone(true);
    } catch {
      setError("Немає зв'язку з сервером. Перевірте, що бекенд запущений.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <AuthScreen title="Пароль змінено" lead="Тепер увійди з новим паролем.">
        <div className="auth__form">
          <Link className="btn" to="/">
            Увійти
          </Link>
        </div>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Змінити пароль" lead="Вкажіть пошту акаунта і новий пароль.">
      <form className="auth__form" onSubmit={(event) => void handleSubmit(event)}>
        <label>
          Електронна пошта
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Новий пароль
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label>
          Повторіть пароль
          <input
            type="password"
            name="passwordConfirm"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        {error ? <p className="auth__error">{error}</p> : null}
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Зберігаємо…" : "Змінити пароль"}
        </button>
        <p className="auth__note">
          <Link to="/">Повернутися до входу</Link>
        </p>
      </form>
    </AuthScreen>
  );
}
