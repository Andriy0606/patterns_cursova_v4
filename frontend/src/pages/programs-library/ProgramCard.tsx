import { Link } from "react-router-dom";
import "./program-card.css";

type ProgramCardProps = {
  id: number;
  name: string;
  image: string | null;
  editTo?: string;
  onSelect?: () => void;
  disabled?: boolean;
  busy?: boolean;
};

export default function ProgramCard({ id, name, image, editTo, onSelect, disabled, busy }: ProgramCardProps) {
  return (
    <article className="card program-card">
      <div className="card__photo">
        {image ? <img src={image} alt="" /> : null}
      </div>
      <div className="card__body">
        <h3 className="program-card__name">
          <Link to={`/programs/${id}`}>{name}</Link>
        </h3>
        <div className="program-card__actions">
          <Link className="btn btn--ghost" to={`/programs/${id}`}>
            Деталі
          </Link>
          {editTo ? (
            <Link className="btn" to={editTo}>
              Змінити
            </Link>
          ) : (
            <button type="button" className="btn" onClick={onSelect} disabled={!onSelect || disabled}>
              {busy ? "Обираємо…" : "Обрати"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
