import { useState, type SubmitEvent } from "react";
import type { MomentInput } from "../types";
import { parseTimestamp } from "../utils/time";

interface AnalyseMomentsPageProps {
  onStart: (moments: MomentInput[]) => void;
}

export default function AnalyseMomentsPage({
  onStart,
}: AnalyseMomentsPageProps) {
  const [timestamp, setTimestamp] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [moments, setMoments] = useState<MomentInput[]>([]);

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // form submit would otherwise reload the page

    const seconds = parseTimestamp(timestamp);
    if (seconds === null) {
      setError("Use the format MM:SS OR HH:MM:SS, e.g. 28:18 or 1:24:59");
      return;
    }

    const moment = {
      id: crypto.randomUUID(),
      timestamp: timestamp.trim(),
      seconds,
      title: title.trim(),
    };
    setMoments((current) =>
      [...current, moment].sort((a, b) => a.seconds - b.seconds),
    );
    setTimestamp("");
    setTitle("");
    setError(null);
  }

  function handleRemove(id: string) {
    setMoments((current) => current.filter((moment) => moment.id !== id));
  }

  return (
    <main>
      <section className="panel">
        <h1>Insert moment timestamps</h1>

        <form className="moment-form" onSubmit={handleAdd}>
          <input
            aria-label="Timestamp"
            placeholder="HH:MM:SS"
            value={timestamp}
            onChange={(event) => setTimestamp(event.target.value)}
          />
          <input
            aria-label="Title (optional)"
            placeholder="Title (optional)"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <button type="submit">Add</button>
        </form>
        {error && <p className="form-error">{error}</p>}

        {moments.length === 0 ? (
          <p className="empty-list">No moments added yet</p>
        ) : (
          <ul className="moment-list">
            {moments.map((moment) => (
              <li key={moment.id}>
                <span className="moment-time">{moment.timestamp}</span>
                <span className="moment-title">{moment.title}</span>
                <button
                  type="button"
                  aria-label={`Remove ${moment.timestamp}`}
                  onClick={() => handleRemove(moment.id)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          className="start-button"
          disabled={moments.length === 0}
          onClick={() => onStart(moments)}
        >
          Start
        </button>
      </section>
    </main>
  );
}
