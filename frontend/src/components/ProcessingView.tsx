import { formatDuration } from "../utils/time";
import styles from "./ProcessingView.module.css";

interface ProcessingViewProps {
  momentCount: number;
  progress: number | null; // 0 or 1, or null while unknown
  remainingSeconds: number | null;
}

export default function ProcessingView({
  momentCount,
  progress,
  remainingSeconds,
}: ProcessingViewProps) {
  return (
    <main>
      <section className="panel">
        <h1>Processing moments</h1>
        <p>
          Analysing {momentCount} {momentCount === 1 ? "moment" : "moments"}.
          You can keep this page open while it runs.
        </p>
        <progress
          value={progress ?? undefined}
          max={1}
          className={styles.progressBar}
        />
        <p className={styles.eta}>
          {remainingSeconds === null
            ? "Estimating time..."
            : `Estimated time: ${formatDuration(remainingSeconds)}`}
        </p>
      </section>
    </main>
  );
}
