import { useRef, useState } from "react";
import { MATCH_VIDEO_URL } from "../api";
import type { MomentInput } from "../types";
import { formatTimestamp } from "../utils/time";
import styles from "./WatchVideoPage.module.css";

interface WatchVideoPageProps {
  onStart: (moments: MomentInput[]) => Promise<void>;
  onBack: () => void;
}

/** The whole match: the coach pauses where something happens and adds it as a moment. */
export default function WatchVideoPage({
  onStart,
  onBack,
}: WatchVideoPageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [second, setSecond] = useState(0); // The whole second the video is at
  const [videoError, setVideoError] = useState(false);
  const [moments, setMoments] = useState<MomentInput[]>([]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const alreadyAdded = moments.some((moment) => moment.seconds === second);

  function updateSecond() {
    setSecond(Math.floor(videoRef.current?.currentTime ?? 0));
  }

  function handleAdd() {
    const moment: MomentInput = {
      id: crypto.randomUUID(),
      timestamp: formatTimestamp(second), // Written the way a coach would note it
      seconds: second,
      title: "",
    };
    setMoments((current) =>
      [...current, moment].sort((a, b) => a.seconds - b.seconds),
    );
  }

  function handleTitle(id: string, title: string) {
    setMoments((current) =>
      current.map((moment) =>
        moment.id === id ? { ...moment, title } : moment,
      ),
    );
  }

  function handleRemove(id: string) {
    setMoments((current) => current.filter((moment) => moment.id !== id));
  }

  function jumpTo(seconds: number) {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = seconds;
  }

  async function handleStart() {
    setStarting(true);
    setStartError(null);
    try {
      await onStart(
        moments.map((moment) => ({ ...moment, title: moment.title.trim() })),
      );
    } catch (err) {
      setStartError(err instanceof Error ? err.message : String(err));
      setStarting(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <button type="button" onClick={onBack}>
          ← Start
        </button>
        <h1>Watch the match</h1>
      </div>

      <div className={styles.layout}>
        <div>
          <video
            ref={videoRef}
            className={styles.video}
            src={MATCH_VIDEO_URL}
            controls
            preload="metadata"
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
            onTimeUpdate={updateSecond}
            onSeeked={updateSecond}
            onError={() => setVideoError(true)}
          />
          {videoError && (
            <p className={styles.error}>
              The match video could not be loaded. Check that the backend is
              running and that the video is in backend/data/input/.
            </p>
          )}
          <div className={styles.addRow}>
            <button
              type="button"
              onClick={handleAdd}
              disabled={!paused || alreadyAdded || videoError}
            >
              Add {formatTimestamp(second)} to moments
            </button>
            <span className={styles.hint}>
              {!paused
                ? "Pause where something happens to add it."
                : alreadyAdded
                  ? "This time is already in the list."
                  : "Each moment is analysed 30 s before and after this time."}
            </span>
          </div>
        </div>

        <section className={styles.side} aria-label="Moments to analyse">
          <h2>Moments to analyse</h2>
          {moments.length === 0 ? (
            <p className={styles.empty}>No moments added yet</p>
          ) : (
            <ul className={styles.list}>
              {moments.map((moment) => (
                <li key={moment.id}>
                  <button
                    type="button"
                    className={styles.time}
                    title="Show this moment in the video"
                    onClick={() => jumpTo(moment.seconds)}
                  >
                    {moment.timestamp}
                  </button>
                  <input
                    aria-label={`Title for ${moment.timestamp} (optional)`}
                    placeholder="Title (optional)"
                    value={moment.title}
                    onChange={(event) =>
                      handleTitle(moment.id, event.target.value)
                    }
                  />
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
            disabled={moments.length === 0 || starting}
            onClick={handleStart}
          >
            {starting
              ? "Starting..."
              : `Analyse ${moments.length} ${moments.length === 1 ? "moment" : "moments"}`}
          </button>
          {startError && <p className={styles.error}>{startError}</p>}
        </section>
      </div>
    </main>
  );
}
