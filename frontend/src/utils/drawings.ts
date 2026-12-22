import type { Drawing } from "../types";

/** Whether a drawing is shown on a frame. Player shapes follow the players on every frame. */
export function isShownOn(drawing: Drawing, frameIndex: number | null): boolean {
  return drawing.kind === "players" || drawing.frame_index === frameIndex;
}