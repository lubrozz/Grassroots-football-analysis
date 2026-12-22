import { teamColour } from "../utils/overlay";
import styles from "./PlayerPanel.module.css";

interface PlayerPanelProps {
  trackId: number;
  automaticTeam: number | null | undefined; // undefined: the track is not in the clip data
  override: number | null | undefined; // undefined: no correction
  onSetTeam: (team: number | null) => void;
  onReset: () => void;
}

const TEAM_OPTIONS: { team: number | null; label: string }[] = [
  { team: 0, label: "Team A" },
  { team: 1, label: "Team B" },
  { team: null, label: "Not a player" },
];

function teamName(team: number | null | undefined): string {
  return (
    TEAM_OPTIONS.find((option) => option.team === team)?.label ?? "unknown"
  );
}

/** Details of the one selected player, with buttons to correct the team. */
export default function PlayerPanel({
  trackId,
  automaticTeam,
  override,
  onSetTeam,
  onReset,
}: PlayerPanelProps) {
  const corrected = override !== undefined;
  const team = corrected ? override : (automaticTeam ?? null);

  return (
    <section className={styles.panel} aria-label={`Player ${trackId}`}>
      <h2>Player {trackId}</h2>
      <div className={styles.row}>
        <span>Team:</span>
        {TEAM_OPTIONS.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={team === option.team}
            className={team === option.team ? styles.active : undefined}
            onClick={() => onSetTeam(option.team)}
          >
            <span
              className={styles.swatch}
              style={{ background: teamColour(option.team) }}
            />
            {option.label}
          </button>
        ))}
        <button type="button" onClick={onReset} disabled={!corrected}>
          Automatic
        </button>
      </div>
      <p className={styles.note}>
        {corrected
          ? `Corrected by you. Automatic assignment: ${teamName(automaticTeam)}.`
          : "Assigned automatically from the shirt colour."}
      </p>
    </section>
  );
}
