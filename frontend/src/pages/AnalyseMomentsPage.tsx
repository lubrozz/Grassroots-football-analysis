import { useState, type SubmitEvent } from "react";
import type { MomentInput } from "../types";
import { parseTimestamp } from "../utils/time";
import styles from "./AnalyseMomentsPage.module.css";

interface AnalyseMomentsPageProps {
  onStart: (moments: MomentInput[]) => Promise<void>;
  onBack: () => void;
}

export default function AnalyseMomentsPage({
  onStart,
  onBack,
}: AnalyseMomentsPageProps) {
  const [timestamp, setTimestamp] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [moments, setMoments] = useState<MomentInput[]>([]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  async function handleStart() {
    setStarting(true);
    setStartError(null);
    try {
      await onStart(moments);
    } catch (err) {
      setStartError(err instanceof Error ? err.message : String(err));
      setStarting(false);
    }
  }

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
      <div className={styles.header}>
        <button type="button" onClick={onBack}>
          ← Start
        </button>
        <h1>Analyse moments</h1>
      </div>
      <section className="panel">
        <h1>Insert moment timestamps</h1>

        <form className={styles.momentForm} onSubmit={handleAdd}>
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
        {error && <p className={styles.formError}>{error}</p>}

        {moments.length === 0 ? (
          <p className={styles.emptyList}>No moments added yet</p>
        ) : (
          <ul className={styles.momentList}>
            {moments.map((moment) => (
              <li key={moment.id}>
                <span className={styles.momentTime}>{moment.timestamp}</span>
                <span className={styles.momentTitle}>{moment.title}</span>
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
          className={styles.startButton}
          disabled={moments.length === 0}
          onClick={handleStart}
        >
          {starting ? "Starting..." : "Start"}
        </button>
        {startError && <p className={styles.formError}>{startError}</p>}
      </section>
    </main>
  );
}
