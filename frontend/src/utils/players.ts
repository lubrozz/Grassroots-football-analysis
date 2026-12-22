import type { MomentClip, PlayerSnapshot, SquadPlayer } from "../types";

/** A player as shown on the frame: with the text written above them. */
export interface ShownPlayer extends PlayerSnapshot {
  label: string;
}

/** The players with the coach's team corrections applied. */
export function withTeamOverrides(
  players: PlayerSnapshot[],
  overrides: Record<number, number | null>,
): PlayerSnapshot[] {
  return players.map((player) =>
    player.track_id in overrides
      ? { ...player, team: overrides[player.track_id] }
      : player,
  );
}

/**
 * The team the backend assigned to each track. A track keeps one team for the
 * whole clip (majority vote in TeamClassifier), so the first frame it is in is enough.
 */
export function automaticTeams(clip: MomentClip): Map<number, number | null> {
  const teams = new Map<number, number | null>();
  for (const frame of clip.frames) {
    for (const player of frame.players) {
      if (!teams.has(player.track_id)) teams.set(player.track_id, player.team);
    }
  }
  return teams;
}

/** "10 Mads", or just "Mads" for a player without a shirt number. */
export function squadLabel(player: SquadPlayer): string {
  return player.number === null ? player.name : `${player.number} ${player.name}`;
}

/**
 * Adds the text shown above each player: the squad name the coach gave the track,
 * or the track ID if the track has no name (or the player was removed from the squad).
 */
export function withLabels(
  players: PlayerSnapshot[],
  playerNames: Record<number, string>,
  squadById: Map<string, SquadPlayer>,
): ShownPlayer[] {
  return players.map((player) => {
    const squadPlayer = squadById.get(playerNames[player.track_id]);
    return {
      ...player,
      label: squadPlayer ? squadLabel(squadPlayer) : String(player.track_id),
    };
  });
}