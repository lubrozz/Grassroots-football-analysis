import type { MomentClip } from "../types";

/** The frame shown at a given video time. Video time 0 is the clip's first frame. */
export function frameIndexAt(clip: MomentClip, seconds: number): number {
  // A frame is shown from its start time until the next frame starts,
  // so the frame at a time is the one that started last (floor).
  // The small epsilon guards against 0.9999… from floating point.
  return clip.start_frame_index + Math.floor(seconds * clip.fps + 1e-3);
}

/** Video time of the moment's key frame, in the middle of the frame. */
export function keyFrameTime(clip: MomentClip): number {
  return (clip.key_frame_index - clip.start_frame_index + 0.5) / clip.fps;
}