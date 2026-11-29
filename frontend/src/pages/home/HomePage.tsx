import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "../../components/modal/Modal.tsx";
import { useSession } from "../../lib/session.tsx";
import "./home.css";

export default function HomePage() {
  const navigate = useNavigate();
  const { user, logout } = useSession();
  // Поки бекенд програм не готовий — вважаємо, що програм ще немає.
  const hasPrograms = false;
  const [noProgramOpen, setNoProgramOpen] = useState(!hasPrograms);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <main className="home">
      <header className="home__top">
        <p className="home__mark">TrainYourself</p>
        <div className="home__account">
          <p className="home__user">{user?.name}</p>
          <button className="home__logout" type="button" onClick={handleLogout}>
            Вийти
          </button>
        </div>
      </header>

      <h1>Твій простір</h1>
      <p className="home__lead">
        Прогрес, найближчі заняття та твої програми. Скласти індивідуальну або
        обрати готову можна з окремих екранів.
      </p>

      <section className="home__section">
        <h2>Найближчі заняття</h2>
        <p className="home__hint">Заплановані тренування на найближчі дні.</p>
        <p className="home__empty">Поки немає запланованих занять.</p>
      </section>

      <section className="home__section">
        <h2>Мої програми</h2>
        <p className="home__hint">Індивідуальні та обрані з бібліотеки.</p>
        {hasPrograms ? null : (
          <p className="home__empty">Програм ще немає.</p>
        )}
      </section>

      <section className="home__section">
        <h2>Прогрес</h2>
        <p className="home__hint">
          Вага та завершені тренування за обраний період.
        </p>
        <p className="home__empty">Графік зʼявиться, коли будуть дані.</p>
      </section>

      <section className="home__section">
        <h2>Далі</h2>
        <ul className="home__links">
          <li>
            <Link to="/programs/library">Бібліотека програм</Link>
          </li>
          <li>
            <Link to="/programs/new">Скласти індивідуальну</Link>
          </li>
          <li>
            <span>Челенджі, досягнення, рейтинг з друзями — наступні екрани</span>
          </li>
        </ul>
      </section>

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
