import type { PlayerSnapshot } from "../types";

// Team 0 is the lighter jersey cluster (see TeamClassifier.fit).
// Fixed colours for now; the real jersey colours can come from the backend later.
const TEAM_COLOURS = ["#f8f9fa", "#e63946"];
const UNKNOWN_COLOUR = "#ffd166";

function teamColour(team: number | null): string {
  return team === null ? UNKNOWN_COLOUR : (TEAM_COLOURS[team] ?? UNKNOWN_COLOUR);
}

/** Draws a ring under each player's feet and their track ID above the head. */
export function drawPlayers(
  ctx: CanvasRenderingContext2D,
  players: PlayerSnapshot[],
): void {
  clearOverlay(ctx);
  for (const player of players) {
    const [footX, footY] = player.foot_position;
    const box = player.bounding_box;
    const colour = teamColour(player.team);

    // Ring on the ground, like in TV graphics
    ctx.beginPath();
    ctx.ellipse(footX, footY, box.width / 2, box.width / 6, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Track ID above the head
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = colour;
    ctx.fillText(String(player.track_id), footX, box.y - 6);
  }
}

export function clearOverlay(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}