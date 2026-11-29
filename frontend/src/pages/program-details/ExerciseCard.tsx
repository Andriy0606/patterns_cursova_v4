import "./exercise-card.css";

type ExerciseCardProps = {
  name: string;
  day: number;
  type: string;
  repetitions: number;
  muscles: string[];
  difficulty: string;
  equipment: string[];
  image: string | null;
};

export default function ExerciseCard({
  name,
  day,
  type,
  repetitions,
  muscles,
  difficulty,
  equipment,
  image,
}: ExerciseCardProps) {
  return (
    <article className="card exercise-card">
      <div className="card__photo">
        {image ? <img src={image} alt="" /> : null}
      </div>
      <div className="card__body">
        <p className="exercise-card__meta">
          День {day} · {type} · {repetitions} повт.
        </p>
        <h3 className="exercise-card__name">{name}</h3>
        <dl className="exercise-card__facts">
          <div>
            <dt>Мʼязи</dt>
            <dd>{muscles.join(", ")}</dd>
          </div>
          <div>
            <dt>Складність</dt>
            <dd>{difficulty}</dd>
          </div>
          <div>
            <dt>Обладнання</dt>
            <dd>{equipment.length > 0 ? equipment.join(", ") : "немає"}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
