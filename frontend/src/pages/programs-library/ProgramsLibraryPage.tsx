import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProgramCard from "./ProgramCard.tsx";
import "./programs-library.css";

const PROGRAM_GROUPS = [
  "Груди",
  "Руки",
  "Ноги",
  "Прес",
  "Спина",
  "Фул баді",
] as const;

type ProgramGroup = (typeof PROGRAM_GROUPS)[number];

type LibraryProgram = {
  id: number;
  name: string;
  group: string;
  image: string | null;
};

export default function ProgramsLibraryPage() {
  const [activeGroup, setActiveGroup] = useState<ProgramGroup>("Груди");
  const [programs, setPrograms] = useState<LibraryProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/programs/library");
        if (!response.ok) {
          throw new Error("Не вдалося завантажити програми");
        }
        const data = (await response.json()) as LibraryProgram[];
        if (!cancelled) {
          setPrograms(data);
        }
      } catch {
        if (!cancelled) {
          setError("Немає зв'язку з сервером або бібліотека недоступна.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = programs.filter((program) => program.group === activeGroup);

  return (
    <main className="programs-library rails--both">
      <Link className="programs-library__back" to="/home">
        ← На головну
      </Link>
      <h1>Готові програми</h1>
      <p className="programs-library__lead">
        Обери групу, а нижче зʼявляться програми для неї.
      </p>

      <nav className="programs-library__groups" aria-label="Групи програм">
        <ul className="programs-library__group-list">
          {PROGRAM_GROUPS.map((group) => (
            <li key={group}>
              <button
                type="button"
                className={
                  group === activeGroup
                    ? "programs-library__group is-active"
                    : "programs-library__group"
                }
                onClick={() => setActiveGroup(group)}
              >
                {group}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section
        className="programs-library__programs"
        aria-label={`Програми: ${activeGroup}`}
      >
        {loading ? (
          <p className="programs-library__empty">Завантаження…</p>
        ) : error ? (
          <p className="programs-library__empty">{error}</p>
        ) : visible.length > 0 ? (
          <div className="programs-library__grid">
            {visible.map((program) => (
              <ProgramCard
                key={program.id}
                id={program.id}
                name={program.name}
                image={program.image}
              />
            ))}
          </div>
        ) : (
          <p className="programs-library__empty">
            У цій групі поки немає програм.
          </p>
        )}
      </section>
    </main>
  );
}
