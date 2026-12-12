import { momentImageUrl } from "../api";
import type { MomentSnapshot } from "../types";
import { formatTimestamp } from "../utils/time";
import styles from "./MomentCard.module.css";

interface MomentCardProps {
  snapshot: MomentSnapshot;
  onSelect: () => void;
}

export default function MomentCard({ snapshot, onSelect }: MomentCardProps) {
  const { moment, frame_index, players } = snapshot;
  const timestamp = moment.label || formatTimestamp(moment.time_seconds);

  return (
    <button type="button" className={styles.card} onClick={onSelect}>
      <img
        className={styles.thumbnail}
        src={momentImageUrl(frame_index)}
        alt={`Moment at ${timestamp}`}
        loading="lazy"
      />
      <div className={styles.info}>
        <span className={styles.timestamp}>{timestamp}</span>
        {moment.title && <span className={styles.title}>{moment.title}</span>}
        <span className={styles.players}>
          {players.length} {players.length === 1 ? "player" : "players"}{" "}
          detected
        </span>
      </div>
    </button>
  );
}
