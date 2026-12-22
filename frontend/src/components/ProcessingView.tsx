import { useEffect } from "react";
import { useAnalysisStatus } from "../hooks/useAnalysisStatus";
import { formatDuration } from "../utils/time";
import styles from "./ProcessingView.module.css";

interface ProcessingViewProps {
  jobId: string;
  momentCount: number;
  onDone: (frameIndices: number[]) => void;
  onBack: () => void;
}

export default function ProcessingView({
  jobId,
  momentCount,
  onDone,
  onBack,
}: ProcessingViewProps) {
  const { status, error } = useAnalysisStatus(jobId);

  useEffect(() => {
    if (status?.status === "done") {
      onDone(status.frame_indices);
    }
  }, [status, onDone]);

  const failure = error ?? (status?.status === "failed" ? status.error : null);
  const remaining = status?.remaining_seconds ?? null;
  if (failure) {
    return (
      <main>
        <section className="panel">
          <h1>Processing failed</h1>
          <p className={styles.error}>{failure}</p>
          <button type="button" onClick={onBack}>
            Back
          </button>
        </section>
      </main>
    );
  }

  return (
    <main>
      <section className="panel">
        <h1>Processing moments</h1>
        <p>
          Analysing {momentCount} {momentCount === 1 ? "moment" : "moments"}.
          You can keep this page open while it runs.
        </p>
        <progress
          value={status?.progress ?? undefined}
          max={1}
          className={styles.progressBar}
        />
        <p className={styles.eta}>
          {remaining === null
            ? "Estimating time..."
            : `Estimated time: ${formatDuration(remaining)}`}
        </p>
      </section>
    </main>
  );
}
