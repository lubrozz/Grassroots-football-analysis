import { momentClipUrl } from "../api";
import type { MomentSnapshot } from "../types";
import { formatTimestamp } from "../utils/time";
import styles from "./ClipPage.module.css";

interface ClipPageProps {
  snapshot: MomentSnapshot;
  onBack: () => void;
}

export default function ClipPage({ snapshot, onBack }: ClipPageProps) {
  const { moment, frame_index, frame_width, frame_height } = snapshot;
  const timestamp = moment.label || formatTimestamp(moment.time_seconds);

  return (
    <main>
      <div className={styles.header}>
        <button type="button" onClick={onBack}>
          ← Back to moments
        </button>
        <h1>
          {timestamp}
          {moment.title && (
            <span className={styles.title}> · {moment.title}</span>
          )}
        </h1>
      </div>

      <video
        className={styles.video}
        src={momentClipUrl(frame_index)}
        width={frame_width}
        height={frame_height}
        controls
        preload="metadata"
      />
    </main>
  );
}
