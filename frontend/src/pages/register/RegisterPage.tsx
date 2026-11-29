import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import signInImage from "../../assets/sign-in-image.png";
import AuthScreen from "../../components/auth-screen/AuthScreen.tsx";
import { apiErrorMessage } from "../../lib/api-error-message.ts";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const gender = String(form.get("gender") ?? "");

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") ?? "").trim(),
          email: String(form.get("email") ?? "").trim(),
          password: String(form.get("password") ?? ""),
          gender,
          age: Number(form.get("age")),
          height: Number(form.get("height")),
          weight: Number(form.get("weight")),
        }),
      });

      if (response.status === 201) {
        navigate("/");
        return;
      }

      const payload = (await response.json().catch(() => null)) as
        | { message?: string; code?: string }
        | null;
      setError(
        apiErrorMessage(
          response.status,
          payload,
          "Не вдалося зареєструватися. Спробуйте ще раз.",
        ),
      );
    } catch {
      setError("Немає зв'язку з сервером. Перевірте, що бекенд запущений.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthScreen
      className="rails--left"
      title="Реєстрація"
      lead="Розкажи про себе — ми підберемо тренування під тебе"
      imageSrc={signInImage}
      imageCaption="Наступна версія тебе починається тут!"
    >
      <form className="auth__form" onSubmit={handleSubmit}>
        <label>
          Ім'я
          <input type="text" name="name" autoComplete="name" required />
        </label>
        <label>
          Електронна пошта
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Пароль
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label>
          Стать
          <select name="gender" defaultValue="" required>
            <option value="" disabled>
              Оберіть
            </option>
            <option value="Жіноча">Жіноча</option>
            <option value="Чоловіча">Чоловіча</option>
          </select>
        </label>
        <label>
          Вік
          <input type="number" name="age" min="1" inputMode="numeric" required />
        </label>
        <label>
          Зріст, см
          <input type="number" name="height" min="1" inputMode="numeric" required />
        </label>
        <label>
          Вага, кг
          <input
            type="number"
            name="weight"
            min="1"
            step="0.1"
            inputMode="decimal"
            required
          />
        </label>
        {error ? <p className="auth__error">{error}</p> : null}
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Реєстрація…" : "Зареєструватися"}
        </button>
        <p className="auth__note">
          Вже є акаунт? <Link to="/">Увійти</Link>
        </p>
      </form>
    </AuthScreen>
  );
}
