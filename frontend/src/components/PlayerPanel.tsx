import type { SquadPlayer } from "../types";
import { teamColour } from "../utils/overlay";
import { squadLabel } from "../utils/players";
import styles from "./PlayerPanel.module.css";

interface PlayerPanelProps {
  trackId: number;
  automaticTeam: number | null | undefined; // undefined: the track is not in the clip data
  override: number | null | undefined; // undefined: no correction
  onSetTeam: (team: number | null) => void;
  onReset: () => void;
  squad: SquadPlayer[];
  squadPlayerId: string | undefined; // The name given to this track, if any
  otherTracksWithName: number[]; // Tracks joined with this one by the same name
  onSetName: (squadPlayerId: string | undefined) => void;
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

/** Details of the one selected player: their name from the squad, and their team. */
export default function PlayerPanel({
  trackId,
  automaticTeam,
  override,
  onSetTeam,
  onReset,
  squad,
  squadPlayerId,
  otherTracksWithName,
  onSetName,
}: PlayerPanelProps) {
  const corrected = override !== undefined;
  const team = corrected ? override : (automaticTeam ?? null);
  const named = squad.find((player) => player.id === squadPlayerId);

  return (
    <section className={styles.panel} aria-label={`Player ${trackId}`}>
      <h2>
        {named ? squadLabel(named) : `Player ${trackId}`}
        <span className={styles.track}> · track {trackId}</span>
      </h2>

      <div className={styles.row}>
        <label htmlFor="player-name">Name:</label>
        <select
          id="player-name"
          value={named ? named.id : ""}
          onChange={(event) => onSetName(event.target.value || undefined)}
          disabled={squad.length === 0}
        >
          <option value="">No name</option>
          {squad.map((player) => (
            <option key={player.id} value={player.id}>
              {squadLabel(player)}
            </option>
          ))}
        </select>
        {squad.length === 0 && (
          <span className={styles.note}>
            Add players on the Squad page first.
          </span>
        )}
        {otherTracksWithName.length > 0 && (
          <span className={styles.note}>
            Also on track {otherTracksWithName.join(", ")} (same player after an
            ID switch).
          </span>
        )}
      </div>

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
          ? `Team corrected by you. Automatic assignment: ${teamName(automaticTeam)}.`
          : "Team assigned automatically from the shirt colour."}
      </p>
    </section>
  );
}
