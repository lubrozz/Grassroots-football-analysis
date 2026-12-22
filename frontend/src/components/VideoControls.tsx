import { formatTimestamp } from "../utils/time";
import styles from "./VideoControls.module.css";

interface VideoControlsProps {
  paused: boolean;
  currentTime: number; // Seconds into the clip
  duration: number;
  matchTimeOffset: number | null; // Match time of the clip's start, once known
  canStep: boolean; // Stepping needs the clip's fps
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onStep: (frames: number) => void;
  onJumpToMoment: () => void;
}

/** Play/pause, a time slider, frame stepping and a jump back to the moment. */
export default function VideoControls({
  paused,
  currentTime,
  duration,
  matchTimeOffset,
  canStep,
  onTogglePlay,
  onSeek,
  onStep,
  onJumpToMoment,
}: VideoControlsProps) {
  // Show the match clock, so the time matches what the coach noted down
  const shownTime =
    matchTimeOffset === null ? currentTime : matchTimeOffset + currentTime;

  return (
    <div className={styles.controls}>
      <button type="button" onClick={onTogglePlay} className={styles.play}>
        {paused ? "▶ Play" : "❚❚ Pause"}
      </button>
      <button
        type="button"
        onClick={() => onStep(-1)}
        disabled={!canStep}
        aria-label="Previous frame"
        title="Previous frame"
      >
        ◀
      </button>
      <button
        type="button"
        onClick={() => onStep(1)}
        disabled={!canStep}
        aria-label="Next frame"
        title="Next frame"
      >
        ▶
      </button>
      <input
        type="range"
        className={styles.slider}
        aria-label="Position in clip"
        min={0}
        max={duration || 0}
        step="any"
        value={currentTime}
        onChange={(event) => onSeek(Number(event.target.value))}
      />
      <span className={styles.time}>{formatTimestamp(shownTime)}</span>
      <button type="button" onClick={onJumpToMoment} disabled={!canStep}>
        Jump to moment
      </button>
    </div>
  );
}
