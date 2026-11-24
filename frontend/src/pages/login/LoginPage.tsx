import { type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthScreen from "../../components/auth-screen/AuthScreen.tsx";
import { apiErrorMessage } from "../../lib/api-error-message.ts";

export default function LoginPage() {
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? "").trim(),
          password: String(form.get("password") ?? ""),
        }),
      });

      if (response.ok) {
        navigate("/home");
        return;
      }

      const payload = (await response.json().catch(() => null)) as
        | { message?: string; code?: string }
        | null;
      alert(apiErrorMessage(response.status, payload, "Невірний логін або пароль"));
    } catch {
      alert("Немає зв'язку з сервером. Перевірте, що бекенд запущений.");
    }
  }

  return (
    <AuthScreen
      title="Увійти"
      lead="Введіть пошту і пароль свого акаунта щоб продовжити тренування"
    >
      <form className="auth__form" onSubmit={handleSubmit}>
        <label>
          Електронна пошта
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Пароль
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            minLength={8}
            required
          />
        </label>
        <button type="submit">Увійти</button>
        <p className="auth__note">
          Немає акаунта? <Link to="/register">Зареєструватися</Link>
        </p>
        <p className="auth__note">
          <Link to="/change-password">Забули пароль?</Link>
        </p>
      </form>
    </AuthScreen>
  );
}
