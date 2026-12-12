import { useNavigate } from "react-router-dom";
import { useSession } from "../../lib/session.tsx";
import "./app-header.css";

export default function AppHeader() {
  const navigate = useNavigate();
  const { user, logout } = useSession();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <header className="app-header">
      <p className="app-header__mark">TrainYourself</p>
      {user ? (
        <div className="app-header__account">
          <p className="app-header__user">{user.name}</p>
          <button className="app-header__logout" type="button" onClick={handleLogout}>
            Вийти
          </button>
        </div>
      ) : null}
    </header>
  );
}
