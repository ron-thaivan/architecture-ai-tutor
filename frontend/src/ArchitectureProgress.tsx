import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { STUDIO_LESSONS } from "./studio/lessons";
import type { LearningBarPanelProps } from "./LearningBarPanel";

export default function ArchitectureProgress(props: LearningBarPanelProps) {
  const { user } = useAuth();
  return <Progress key={user?.uid || "guest"} owner={user?.uid || "guest"} {...props} />;
}

function readCompleted(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter(id => STUDIO_LESSONS.some(l => l.id === id)) : [];
  } catch { return []; }
}

function Progress({ owner, variant, onOutlineSectionPreview, embedHeaderEnd }: LearningBarPanelProps & { owner: string }) {
  const key = `architecture-topic-progress:v1:${owner}`;
  const [completed, setCompleted] = useState(() => readCompleted(key));
  const [error, setError] = useState("");
  useEffect(() => {
    const sync = () => setCompleted(readCompleted(key));
    window.addEventListener("architecture-progress-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("architecture-progress-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);
  function toggle(id: string) {
    const current = readCompleted(key);
    const next = current.includes(id) ? current.filter(x => x !== id) : [...current, id];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setCompleted(next); setError("");
      window.dispatchEvent(new Event("architecture-progress-changed"));
    } catch { setError("Progress could not be saved in this browser."); }
  }
  return <section className={`my-learning-bar-page ${variant === "embed" ? "my-learning-bar-page--embed" : ""}`}>
    <header>{variant === "page" ? <h1>Architecture topics</h1> : <strong>Architecture topics</strong>}{embedHeaderEnd}
      <p>{completed.length} / {STUDIO_LESSONS.length} reviewed</p>
      <small>Self-tracked · saved in this browser</small>
    </header>
    <ul className="focs-node">
      {STUDIO_LESSONS.map(lesson => <li key={lesson.id} className="focs-node">
        <div className="focs-node__row">
          <input type="checkbox" checked={completed.includes(lesson.id)} onChange={() => toggle(lesson.id)} aria-label={`Reviewed ${lesson.title}`} />
          {onOutlineSectionPreview ? <button className="focs-node__label" onClick={() => onOutlineSectionPreview({ sectionTitle: lesson.title, sectionHint: lesson.id, path: lesson.id, startBook: 0, endBook: 0 })}>{lesson.title}</button> : <Link to={`/learning?topic=${lesson.id}`}>{lesson.title}</Link>}
        </div>
      </li>)}
    </ul>
    {error && <p role="alert">{error}</p>}
    <Link to="/learning?course=architecture">Practice with exercises →</Link>
  </section>;
}
