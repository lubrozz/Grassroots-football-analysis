import { useEffect, useMemo, useRef, useState } from "react";
import { getClipData, momentClipUrl } from "../api";
import type { MomentClip, MomentSnapshot } from "../types";
import { frameIndexAt, keyFrameTime } from "../utils/clip";
import { clearOverlay, drawPlayers } from "../utils/overlay";
import { formatTimestamp } from "../utils/time";
import styles from "./ClipPage.module.css";

interface ClipPageProps {
  snapshot: MomentSnapshot;
  onBack: () => void;
}

export default function ClipPage({ snapshot, onBack }: ClipPageProps) {
  const { moment, frame_index, frame_width, frame_height } = snapshot;
  const timestamp = moment.label || formatTimestamp(moment.time_seconds);

  const [clip, setClip] = useState<MomentClip | null>(null);
  const [clipError, setClipError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load the players for every frame of the clip
  useEffect(() => {
    let cancelled = false; // Ignore the answer if the page changed meanwhile
    getClipData(frame_index)
      .then((data) => {
        if (!cancelled) setClip(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setClipError(error instanceof Error ? error.message : String(error));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [frame_index]);

  // Look up a frame by index instead of searching the list each time
  const framesByIndex = useMemo(
    () => new Map(clip?.frames.map((frame) => [frame.frame_index, frame])),
    [clip],
  );

  // Jump to the moment when the clip data arrives after the video was ready
  useEffect(() => {
    const video = videoRef.current;
    if (clip && video && video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      video.currentTime = keyFrameTime(clip);
    }
  }, [clip]);

  // ...or when the video gets ready after the clip data arrived
  function handleLoadedMetadata() {
    const video = videoRef.current;
    if (clip && video) video.currentTime = keyFrameTime(clip);
  }

  function overlayContext(): CanvasRenderingContext2D | null {
    return canvasRef.current?.getContext("2d") ?? null;
  }

  function drawCurrentFrame() {
    const video = videoRef.current;
    const ctx = overlayContext();
    if (!clip || !video || !ctx) return;
    const frame = framesByIndex.get(frameIndexAt(clip, video.currentTime));
    drawPlayers(ctx, frame?.players ?? []);
  }

  function handleSeeked() {
    // Scrubbing while playing should not leave a still overlay behind
    if (videoRef.current?.paused) drawCurrentFrame();
  }

  function handlePlay() {
    const ctx = overlayContext();
    if (ctx) clearOverlay(ctx);
  }

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <button type="button" onClick={onBack}>
          ← Back to moments
        </button>
        <h1>
          {timestamp}
          {moment.title && (
            <span className={styles.title}> · {moment.title}</span>
          )}
        </h1>
      </div>

      <div className={styles.player}>
        <video
          ref={videoRef}
          className={styles.video}
          src={momentClipUrl(frame_index)}
          width={frame_width}
          height={frame_height}
          controls
          preload="metadata"
          onLoadedMetadata={handleLoadedMetadata}
          onPause={drawCurrentFrame}
          onSeeked={handleSeeked}
          onPlay={handlePlay}
        />
        {/* Same pixel size as the video, so the backend's coordinates fit directly */}
        <canvas
          ref={canvasRef}
          className={styles.overlay}
          width={frame_width}
          height={frame_height}
        />
      </div>

      {!clip && !clipError && <p className={styles.status}>Loading players…</p>}
      {clipError && (
        <p className={styles.error}>
          Could not load the players ({clipError}). The video still works.
        </p>
      )}
    </main>
  );
}
