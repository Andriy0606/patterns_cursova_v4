import { useEffect, useState } from "react";
import "./progress.css";

type WeightPoint = { date: string; weight: number };
type CalorieTotal = { date: string; calories: number };
type SessionCount = { date: string; count: number };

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

function daysOf(from: string, to: string): string[] {
  const days: string[] = [];
  let cursor = from;
  while (cursor <= to && days.length < 400) {
    days.push(cursor);
    cursor = shift(cursor, 1);
  }
  return days;
}

function shortDate(day: string): string {
  const [, month, date] = day.split("-");
  return `${date}.${month}`;
}

const plot = {
  width: 640,
  height: 220,
  left: 52,
  right: 12,
  top: 16,
  bottom: 36,
};

function formatTick(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function yAt(min: number, max: number, value: number): number {
  const bottom = plot.height - plot.bottom;
  const span = max - min || 1;
  return plot.top + ((max - value) / span) * (bottom - plot.top);
}

/** Шкала навколо ваги, щоб одна точка не висіла посеред порожнього поля. */
function weightTicks(values: number[]): { min: number; max: number; ticks: number[] } {
  let low = Math.min(...values);
  let high = Math.max(...values);
  if (high - low < 4) {
    const mid = (low + high) / 2;
    low = mid - 2;
    high = mid + 2;
  }
  const rough = (high - low) / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / power;
  let step = (fraction <= 1.5 ? 1 : fraction <= 3 ? 2 : fraction <= 7 ? 5 : 10) * power;
  let min = Math.floor(low / step) * step;
  let max = Math.ceil(high / step) * step;
  while (Math.round((max - min) / step) > 5) {
    step *= 2;
    min = Math.floor(low / step) * step;
    max = Math.ceil(high / step) * step;
  }
  const count = Math.round((max - min) / step);
  const ticks = Array.from({ length: count + 1 }, (_, index) =>
    Math.round((min + index * step) * 1000) / 1000,
  );
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

function countTicks(max: number): number[] {
  if (max <= 4) {
    return Array.from({ length: max + 1 }, (_, index) => index);
  }
  return [0, Math.round(max / 2), max];
}

/** Цілі кілокалорії від нуля. Крок не дрібніший за 1. */
function calorieTicks(maxValue: number): { max: number; ticks: number[] } {
  const highest = Math.max(maxValue, 1);
  const rough = highest / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / power;
  let step = (fraction <= 1.5 ? 1 : fraction <= 3 ? 2 : fraction <= 7 ? 5 : 10) * power;
  if (step < 1) {
    step = 1;
  }
  let top = Math.ceil(highest / step) * step;
  while (top / step > 5) {
    step *= 2;
    top = Math.ceil(highest / step) * step;
  }
  const count = Math.round(top / step);
  return {
    max: top,
    ticks: Array.from({ length: count + 1 }, (_, index) => index * step),
  };
}

function ChartFrame({
  ticks,
  scaleMin,
  scaleMax,
  xLabels,
}: {
  ticks: number[];
  scaleMin: number;
  scaleMax: number;
  xLabels: { x: number; text: string; anchor: "start" | "middle" | "end" }[];
}) {
  const bottom = plot.height - plot.bottom;
  const right = plot.width - plot.right;
  return (
    <g>
      {ticks.map((tick) => {
        const y = yAt(scaleMin, scaleMax, tick);
        if (Math.abs(y - bottom) < 0.5) {
          return null;
        }
        return <line key={tick} className="progress__grid" x1={plot.left} x2={right} y1={y} y2={y} />;
      })}
      <line className="progress__axis" x1={plot.left} y1={plot.top} x2={plot.left} y2={bottom} />
      <line className="progress__axis" x1={plot.left} y1={bottom} x2={right} y2={bottom} />
      {ticks.map((tick) => (
        <text
          key={`label-${tick}`}
          x={plot.left - 10}
          y={yAt(scaleMin, scaleMax, tick)}
          textAnchor="end"
          dominantBaseline="middle"
        >
          {formatTick(tick)}
        </text>
      ))}
      {xLabels.map((label) => (
        <text key={`${label.x}-${label.text}`} x={label.x} y={bottom + 20} textAnchor={label.anchor}>
          {label.text}
        </text>
      ))}
    </g>
  );
}

export default function ProgressSection() {
  const today = iso(new Date());
  const [from, setFrom] = useState(() => shift(today, -27));
  const [to, setTo] = useState(today);
  const [weights, setWeights] = useState<WeightPoint[] | null>(null);
  const [calories, setCalories] = useState<CalorieTotal[] | null>(null);
  const [sessions, setSessions] = useState<SessionCount[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (from > to) {
      setWeights(null);
      setCalories(null);
      setSessions(null);
      setError("Початок періоду пізніше за кінець");
      return;
    }

    let cancelled = false;
    setError(null);

    async function load() {
      try {
        const response = await fetch(`/api/progress?from=${from}&to=${to}`);
        if (!response.ok) {
          throw new Error("Не вдалося завантажити прогрес");
        }
        const data = (await response.json()) as {
          weights: WeightPoint[];
          calories: CalorieTotal[];
          sessions: SessionCount[];
        };
        if (!cancelled) {
          setWeights(data.weights);
          setCalories(data.calories);
          setSessions(data.sessions);
        }
      } catch {
        if (!cancelled) {
          setWeights(null);
          setCalories(null);
          setSessions(null);
          setError("Не вдалося завантажити прогрес");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  const empty =
    weights !== null &&
    calories !== null &&
    sessions !== null &&
    weights.length === 0 &&
    calories.length === 0 &&
    sessions.length === 0;

  return (
    <section className="home__section">
      <h2>Прогрес</h2>
      <p className="home__hint">Вага тіла до тренування, спалені калорії і завершені заняття за обраний період.</p>
      <div className="progress__range">
        <label>
          Від
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label>
          До
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
      </div>
      {error ? <p className="home__empty">{error}</p> : null}
      {weights === null && calories === null && sessions === null && !error ? (
        <p className="home__empty">Завантаження…</p>
      ) : null}
      {empty ? <p className="home__empty">Графік зʼявиться, коли будуть дані.</p> : null}
      {weights && weights.length > 0 ? (
        <div className="progress__chart">
          <h3>Вага, кг</h3>
          <WeightChart points={weights} />
        </div>
      ) : null}
      {calories && calories.length > 0 ? (
        <div className="progress__chart">
          <h3>Калорії, ккал</h3>
          <CalorieChart from={from} to={to} totals={calories} />
        </div>
      ) : null}
      {sessions && sessions.length > 0 ? (
        <div className="progress__chart">
          <h3>Завершені заняття</h3>
          <SessionChart from={from} to={to} counts={sessions} />
        </div>
      ) : null}
      {weights && weights.length === 0 && sessions && sessions.length > 0 ? (
        <p className="home__empty">Ваги за цей період ще немає.</p>
      ) : null}
    </section>
  );
}

function WeightChart({ points }: { points: WeightPoint[] }) {
  const scale = weightTicks(points.map((point) => point.weight));
  const right = plot.width - plot.right;
  const innerWidth = right - plot.left;
  const xAt = (index: number) =>
    points.length === 1 ? plot.left + innerWidth / 2 : plot.left + (innerWidth * index) / (points.length - 1);
  const line = points
    .map((point, index) => `${xAt(index)},${yAt(scale.min, scale.max, point.weight)}`)
    .join(" ");

  return (
    <svg viewBox={`0 0 ${plot.width} ${plot.height}`} role="img" aria-label="Вага тіла за період">
      <ChartFrame
        ticks={scale.ticks}
        scaleMin={scale.min}
        scaleMax={scale.max}
        xLabels={[
          {
            x: xAt(0),
            text: shortDate(points[0].date),
            anchor: points.length === 1 ? "middle" : "start",
          },
          ...(points.length > 1
            ? [
                {
                  x: xAt(points.length - 1),
                  text: shortDate(points[points.length - 1].date),
                  anchor: "end" as const,
                },
              ]
            : []),
        ]}
      />
      <polyline points={line} />
      {points.map((point, index) => (
        <circle key={point.date} cx={xAt(index)} cy={yAt(scale.min, scale.max, point.weight)} r={4} />
      ))}
    </svg>
  );
}

function DayBars({
  from,
  to,
  values,
  scaleMax,
  ticks,
  label,
}: {
  from: string;
  to: string;
  values: { date: string; value: number }[];
  scaleMax: number;
  ticks: number[];
  label: string;
}) {
  const days = daysOf(from, to);
  const byDate = new Map(values.map((item) => [item.date, item.value]));
  const right = plot.width - plot.right;
  const bottom = plot.height - plot.bottom;
  const slot = (right - plot.left) / days.length;

  return (
    <svg viewBox={`0 0 ${plot.width} ${plot.height}`} role="img" aria-label={label}>
      <ChartFrame
        ticks={ticks}
        scaleMin={0}
        scaleMax={scaleMax}
        xLabels={[
          { x: plot.left, text: shortDate(days[0]), anchor: "start" },
          ...(days.length > 1
            ? [{ x: right, text: shortDate(days[days.length - 1]), anchor: "end" as const }]
            : []),
        ]}
      />
      {days.map((day, index) => {
        const value = byDate.get(day) ?? 0;
        if (value === 0) {
          return null;
        }
        const y = yAt(0, scaleMax, value);
        return (
          <rect
            key={day}
            x={plot.left + index * slot + 1}
            y={y}
            width={Math.max(slot - 2, 1)}
            height={bottom - y}
          />
        );
      })}
    </svg>
  );
}

function CalorieChart({
  from,
  to,
  totals,
}: {
  from: string;
  to: string;
  totals: CalorieTotal[];
}) {
  const scale = calorieTicks(Math.max(...totals.map((item) => item.calories), 1));
  return (
    <DayBars
      from={from}
      to={to}
      values={totals.map((item) => ({ date: item.date, value: item.calories }))}
      scaleMax={scale.max}
      ticks={scale.ticks}
      label="Спалені калорії за період"
    />
  );
}

function SessionChart({
  from,
  to,
  counts,
}: {
  from: string;
  to: string;
  counts: SessionCount[];
}) {
  const max = Math.max(...counts.map((item) => item.count), 1);
  return (
    <DayBars
      from={from}
      to={to}
      values={counts.map((item) => ({ date: item.date, value: item.count }))}
      scaleMax={max}
      ticks={countTicks(max)}
      label="Завершені заняття за період"
    />
  );
}
