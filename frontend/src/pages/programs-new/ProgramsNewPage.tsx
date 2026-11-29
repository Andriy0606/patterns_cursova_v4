import { Link } from "react-router-dom";
import "./programs-new.css";

export default function ProgramsNewPage() {
  return (
    <main className="programs-stub">
      <h1>Індивідуальна програма</h1>
      <p>
        Тут буде майстер складання програми під твій профіль. Поки що це лише
        заглушка маршруту.
      </p>
      <Link to="/home">Назад на головну</Link>
    </main>
  );
}
