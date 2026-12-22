import type { Drawing, PlayerShapeDrawing, PlayerSnapshot, ShapeDrawing } from "../types";
import type { ShownPlayer } from "./players";

// Team 0 is the lighter jersey cluster (see TeamClassifier.fit).
// Fixed colours for now; the real jersey colours can come from the backend later.
const TEAM_COLOURS = ["#f8f9fa", "#e63946"];
const UNKNOWN_COLOUR = "#ffd166";
const SELECTED_COLOUR = "#00e5ff";
const DIMMED_ALPHA = 0.35; // Players who are not selected, while someone is selected
const DRAWING_COLOUR = "#ff9f1c"; // Coach drawings, distinct from team and selection colours
const AREA_FILL = "rgba(255, 159, 28, 0.25)"; // The drawing colour, see-through
const OUTLINE_COLOUR = "rgba(0, 0, 0, 0.6)"; // Keeps light colours visible on bright grass

const ARROW_SECONDS = 1; // The arrow shows where the player would be in this many seconds
const MIN_ARROW_LENGTH = 8; // Pixels; shorter arrows are mostly noise from standing still
const ARROW_HEAD_LENGTH = 14;

/** Which extra layers to draw on top of the rings and IDs. */
export interface OverlayOptions {
  arrows: boolean;
  trails: boolean;
}

export function teamColour(team: number | null): string {
  return team === null ? UNKNOWN_COLOUR : (TEAM_COLOURS[team] ?? UNKNOWN_COLOUR);
}

/**
 * Draws everything for one frame. Clears the previous drawing first.
 * While players are selected, the others are drawn faded.
 * The coach's drawings are drawn last, on top of everything.
 */
export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  players: ShownPlayer[],
  options: OverlayOptions,
  selected: ReadonlySet<number>,
  drawings: Drawing[],
): void {
  clearOverlay(ctx);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const alphaFor = (player: PlayerSnapshot) =>
    selected.size === 0 || selected.has(player.track_id) ? 1 : DIMMED_ALPHA;

  // Trails first, so rings, arrows and IDs are drawn on top of them
  if (options.trails) {
    for (const player of players) {
      ctx.globalAlpha = alphaFor(player);
      drawTrail(ctx, player);
    }
  }
  for (const player of players) {
    ctx.globalAlpha = alphaFor(player);
    if (selected.has(player.track_id)) drawSelection(ctx, player);
    drawRing(ctx, player);
    if (options.arrows) drawArrow(ctx, player);
    drawId(ctx, player);
  }
  ctx.globalAlpha = 1;
  for (const drawing of drawings) {
  if (drawing.kind === "players") drawPlayerShape(ctx, drawing, players);
  else drawDrawing(ctx, drawing);
}
}

export function clearOverlay(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** Ring on the ground under the player's feet, like in TV graphics. */
function drawRing(ctx: CanvasRenderingContext2D, player: PlayerSnapshot): void {
  const [footX, footY] = player.foot_position;
  const radius = player.bounding_box.width / 2;
  ctx.beginPath();
  ctx.ellipse(footX, footY, radius, radius / 3, 0, 0, 2 * Math.PI);
  strokeWithOutline(ctx, teamColour(player.team), 3);
}

/** A wider ring in a highlight colour around the normal ring. */
function drawSelection(ctx: CanvasRenderingContext2D, player: PlayerSnapshot): void {
  const [footX, footY] = player.foot_position;
  const radius = player.bounding_box.width / 2 + 8;
  ctx.beginPath();
  ctx.ellipse(footX, footY, radius, radius / 3, 0, 0, 2 * Math.PI);
  strokeWithOutline(ctx, SELECTED_COLOUR, 4);
}

/** The player's name, or track ID if unnamed, above the head. */
function drawId(ctx: CanvasRenderingContext2D, player: ShownPlayer): void {
  const [footX] = player.foot_position;
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = teamColour(player.team);
  // A dark edge around the letters keeps names readable on bright grass
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE_COLOUR;
  ctx.strokeText(player.label, footX, player.bounding_box.y - 6);
  ctx.fillText(player.label, footX, player.bounding_box.y - 6);
}

/** Arrow from the feet in the direction the player is moving. */
function drawArrow(ctx: CanvasRenderingContext2D, player: PlayerSnapshot): void {
  if (player.movement === null) return; // Too short a track to know

  const [footX, footY] = player.foot_position;
  const dx = player.movement[0] * ARROW_SECONDS;
  const dy = player.movement[1] * ARROW_SECONDS;
  if (Math.hypot(dx, dy) < MIN_ARROW_LENGTH) return;

  arrowPath(ctx, [footX, footY], [footX + dx, footY + dy], ARROW_HEAD_LENGTH);
  strokeWithOutline(ctx, teamColour(player.team), 4);
}

/**
 * Lines through the players' feet in this frame, filled when there are three or more.
 * Players missing from the frame (lost track, ID switch) are skipped.
 */
function drawPlayerShape(
  ctx: CanvasRenderingContext2D,
  drawing: PlayerShapeDrawing,
  players: PlayerSnapshot[],
): void {
  const feet = drawing.track_ids
    .map((trackId) => players.find((player) => player.track_id === trackId))
    .filter((player) => player !== undefined)
    .map((player) => player.foot_position);
  if (feet.length < 2) return; // Nothing to connect in this frame

  ctx.beginPath();
  ctx.moveTo(feet[0][0], feet[0][1]);
  for (const [x, y] of feet.slice(1)) ctx.lineTo(x, y);
  if (feet.length >= 3) {
    ctx.closePath(); // Back to the first player
    ctx.fillStyle = AREA_FILL;
    ctx.fill();
  }
  strokeWithOutline(ctx, DRAWING_COLOUR, 4);

  // A dot on each player, so the corners are easy to see
  for (const [x, y] of feet) {
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, 2 * Math.PI);
    ctx.fillStyle = DRAWING_COLOUR;
    ctx.fill();
  }
}

/** One shape dragged by the coach. */
function drawDrawing(ctx: CanvasRenderingContext2D, drawing: ShapeDrawing): void {
  const [fromX, fromY] = drawing.from;
  const [toX, toY] = drawing.to;

  switch (drawing.kind) {
    case "arrow":
      arrowPath(ctx, drawing.from, drawing.to, ARROW_HEAD_LENGTH * 1.5);
      strokeWithOutline(ctx, DRAWING_COLOUR, 6);
      break;
    case "line":
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      strokeWithOutline(ctx, DRAWING_COLOUR, 6);
      break;
    case "area":
      // An ellipse that fits in the box between the two corners
      ctx.beginPath();
      ctx.ellipse(
        (fromX + toX) / 2,
        (fromY + toY) / 2,
        Math.abs(toX - fromX) / 2,
        Math.abs(toY - fromY) / 2,
        0,
        0,
        2 * Math.PI,
      );
      ctx.fillStyle = AREA_FILL;
      ctx.fill();
      strokeWithOutline(ctx, DRAWING_COLOUR, 4);
      break;
  }
}

/** Builds the path of a line with an arrow head at `to`. Stroke it afterwards. */
function arrowPath(
  ctx: CanvasRenderingContext2D,
  [fromX, fromY]: [number, number],
  [toX, toY]: [number, number],
  headLength: number,
): void {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const spread = Math.PI / 7; // Half the angle of the arrow head

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  // The two short lines of the head, pointing back from the tip
  ctx.moveTo(
    toX - headLength * Math.cos(angle - spread),
    toY - headLength * Math.sin(angle - spread),
  );
  ctx.lineTo(toX, toY);
  ctx.lineTo(
    toX - headLength * Math.cos(angle + spread),
    toY - headLength * Math.sin(angle + spread),
  );
}

/** Line through the player's earlier foot positions, fading out with age. */
function drawTrail(ctx: CanvasRenderingContext2D, player: PlayerSnapshot): void {
  const trail = player.trail; // Newest first, camera motion already removed
  if (trail.length < 2) return;

  const playerAlpha = ctx.globalAlpha; // Lower when the player is faded out
  ctx.strokeStyle = teamColour(player.team);
  ctx.lineWidth = 4;
  for (let i = 1; i < trail.length; i++) {
    ctx.globalAlpha = playerAlpha * (1 - i / trail.length); // Older segments are more transparent
    ctx.beginPath();
    ctx.moveTo(trail[i - 1][0], trail[i - 1][1]);
    ctx.lineTo(trail[i][0], trail[i][1]);
    ctx.stroke();
  }
  ctx.globalAlpha = playerAlpha;
}

/** Strokes the current path twice: a dark, wider line under the coloured one. */
function strokeWithOutline(
  ctx: CanvasRenderingContext2D,
  colour: string,
  width: number,
): void {
  ctx.strokeStyle = OUTLINE_COLOUR;
  ctx.lineWidth = width + 3;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}