import { formatTimestamp } from "./time";

/**
 * Saves the paused video frame with the overlay on top as a PNG file.
 * Both are drawn onto a new canvas at the video's full resolution.
 */
export async function exportFrame(
  video: HTMLVideoElement,
  overlay: HTMLCanvasElement,
  fileName: string,
): Promise<void> {
  const canvas = document.createElement("canvas");
  canvas.width = overlay.width; // The overlay already has the video's pixel size
  canvas.height = overlay.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("the browser cannot draw the image");

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height); // The frame shown now
  ctx.drawImage(overlay, 0, 0); // Players, arrows and drawings on top

  // toBlob uses a callback; wrapping it in a Promise lets us await it
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("the image could not be created");
  downloadBlob(blob, fileName);
}

/** File name with the moment and the match time of the frame, e.g. "moment_28-18_at_28-05.png". */
export function exportFileName(momentLabel: string, frameMatchSeconds: number): string {
  // ":" is not allowed in file names on Windows
  const safe = (text: string) => text.replaceAll(":", "-").replace(/[^\w-]/g, "");
  return `moment_${safe(momentLabel)}_at_${safe(formatTimestamp(frameMatchSeconds))}.png`;
}

/** Lets the browser download a file made in the page, through a temporary link. */
function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName; // Download instead of opening the image
  link.click();
  // Give the browser a moment to start the download before freeing the memory
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}