import type { PlayerSnapshot } from "../types";

const PADDING = 6; // Pixels around the box that still count as a hit

/**
 * The track ID of the player at a point (in video pixels), or null.
 * When boxes overlap, the player whose box centre is closest wins.
 */
export function playerAt(
  players: PlayerSnapshot[],
  x: number,
  y: number,
): number | null {
  let best: number | null = null;
  let bestDistance = Infinity;
  for (const player of players) {
    const box = player.bounding_box;
    const inside =
      x >= box.x - PADDING &&
      x <= box.x + box.width + PADDING &&
      y >= box.y - PADDING &&
      y <= box.y + box.height + PADDING;
    if (!inside) continue;

    const distance = Math.hypot(
      x - (box.x + box.width / 2),
      y - (box.y + box.height / 2),
    );
    if (distance < bestDistance) {
      best = player.track_id;
      bestDistance = distance;
    }
  }
  return best;
}