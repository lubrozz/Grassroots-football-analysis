import type { MomentClip, PlayerSnapshot } from "../types";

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