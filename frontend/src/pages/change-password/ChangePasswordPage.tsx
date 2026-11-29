import { Link } from "react-router-dom";
import AuthScreen from "../../components/auth-screen/AuthScreen.tsx";

export default function ChangePasswordPage() {
  return (
    <AuthScreen
      title="Змінити пароль"
      lead="Вкажіть пошту акаунта і новий пароль."
    >
      <form
        className="auth__form"
        onSubmit={(event) => event.preventDefault()}
      >
        <label>
          Електронна пошта
          <input type="email" name="email" autoComplete="email" />
        </label>
        <label>
          Новий пароль
          <input type="password" name="password" autoComplete="new-password" />
        </label>
        <label>
          Повторіть пароль
          <input type="password" name="passwordConfirm" autoComplete="new-password" />
        </label>
        <button className="btn" type="submit">Змінити пароль</button>
        <p className="auth__note">
          <Link to="/">Повернутися до входу</Link>
        </p>
      </form>
    </AuthScreen>
  );
}
