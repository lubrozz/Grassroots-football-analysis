import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { getClipData, momentClipUrl } from "../api";
import VideoControls from "../components/VideoControls";
import type { MomentClip, MomentSnapshot, PlayerSnapshot } from "../types";
import {
  frameIndexAt,
  frameTime,
  keyFrameTime,
  matchTime,
} from "../utils/clip";
import { playerAt } from "../utils/hitTest";
import {
  clearOverlay,
  drawOverlay,
  type OverlayOptions,
} from "../utils/overlay";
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
  const [layers, setLayers] = useState<OverlayOptions>({
    arrows: false,
    trails: false,
  });
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(
    new Set(),
  );
  const [paused, setPaused] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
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
    if (!video) return;
    setDuration(video.duration);
    if (clip) video.currentTime = keyFrameTime(clip);
  }

  /** The players in the frame the video shows right now. */
  const playersNow = useCallback((): PlayerSnapshot[] => {
    const video = videoRef.current;
    if (!clip || !video) return [];
    return (
      framesByIndex.get(frameIndexAt(clip, video.currentTime))?.players ?? []
    );
  }, [clip, framesByIndex]);

  // useCallback gives a new function only when its inputs change,
  // which lets the effect below redraw exactly then
  const drawCurrentFrame = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawOverlay(ctx, playersNow(), layers, selectedIds);
  }, [playersNow, layers, selectedIds]);

  // Redraw the paused frame when a layer or the selection changes
  useEffect(() => {
    if (videoRef.current?.paused) drawCurrentFrame();
  }, [drawCurrentFrame]);

  function toggleLayer(layer: keyof OverlayOptions) {
    setLayers((current) => ({ ...current, [layer]: !current[layer] }));
  }

  // Video events

  function handlePause() {
    setPaused(true);
    drawCurrentFrame();
  }

  function handlePlay() {
    setPaused(false);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) clearOverlay(ctx);
  }

  function handleSeeked() {
    setCurrentTime(videoRef.current?.currentTime ?? 0);
    // Scrubbing while playing should not leave a still overlay behind
    if (videoRef.current?.paused) drawCurrentFrame();
  }

  // Controls

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused)
      void video.play(); // play() returns a promise we do not need
    else video.pause();
  }

  function seek(seconds: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(seconds, 0), video.duration || 0);
    setCurrentTime(video.currentTime); // Move the slider right away
  }

  function step(frames: number) {
    const video = videoRef.current;
    if (!video || !clip) return;
    video.pause();
    seek(frameTime(clip, frameIndexAt(clip, video.currentTime) + frames));
  }

  function jumpToMoment() {
    const video = videoRef.current;
    if (!video || !clip) return;
    video.pause();
    seek(keyFrameTime(clip));
  }

  // Selection

  function handleCanvasClick(event: MouseEvent<HTMLCanvasElement>) {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      video.pause(); // A click while playing pauses, like on most video sites
      return;
    }

    // The canvas is shown smaller than its pixel size, so scale the click
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
    const y = ((event.clientY - rect.top) * canvas.height) / rect.height;

    const trackId = playerAt(playersNow(), x, y);
    setSelectedIds((current) => {
      if (trackId === null) return new Set(); // Click on the pitch: clear
      const next = new Set(current);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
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
          preload="metadata"
          onLoadedMetadata={handleLoadedMetadata}
          onPause={handlePause}
          onPlay={handlePlay}
          onSeeked={handleSeeked}
          onTimeUpdate={(event) =>
            setCurrentTime(event.currentTarget.currentTime)
          }
        />
        {/* Same pixel size as the video, so the backend's coordinates fit directly */}
        <canvas
          ref={canvasRef}
          className={styles.overlay}
          width={frame_width}
          height={frame_height}
          onClick={handleCanvasClick}
        />
      </div>

      <VideoControls
        paused={paused}
        currentTime={currentTime}
        duration={duration}
        matchTimeOffset={clip ? matchTime(clip, 0) : null}
        canStep={clip !== null}
        onTogglePlay={togglePlay}
        onSeek={seek}
        onStep={step}
        onJumpToMoment={jumpToMoment}
      />

      <div className={styles.toolbar}>
        <label>
          <input
            type="checkbox"
            checked={layers.arrows}
            onChange={() => toggleLayer("arrows")}
          />
          Movement arrows
        </label>
        <label>
          <input
            type="checkbox"
            checked={layers.trails}
            onChange={() => toggleLayer("trails")}
          />
          Trails
        </label>
        {selectedIds.size > 0 && (
          <span className={styles.selection}>
            Selected: {[...selectedIds].sort((a, b) => a - b).join(", ")}
            <button type="button" onClick={() => setSelectedIds(new Set())}>
              Clear
            </button>
          </span>
        )}
        <span className={styles.hint}>
          {paused
            ? "Click a player to select them."
            : "Pause to see the overlay."}
        </span>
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
