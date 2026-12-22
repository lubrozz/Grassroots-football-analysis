import { useCallback, useEffect, useRef, useState } from "react";
import { getDrawings, saveDrawings } from "../api";
import type { Drawing } from "../types";

export type SaveStatus = "loading" | "saved" | "saving" | "error";

/**
 * The drawings on one moment: loaded from the backend, and saved again after
 * every change. Changes are made with updateDrawings, like a state setter.
 */
export function useDrawings(momentFrameIndex: number) {
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [status, setStatus] = useState<SaveStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false); // Drawing before loading would overwrite the saved ones
  const [changeCount, setChangeCount] = useState(0); // Number of edits by the coach

  // Saves run one after another, so an older save can never overwrite a newer one
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const latestChange = useRef(0);

  // Load the saved drawings
  useEffect(() => {
    let cancelled = false;
    getDrawings(momentFrameIndex)
      .then((saved) => {
        if (cancelled) return;
        setDrawings(saved);
        setLoaded(true);
        setStatus("saved");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStatus("error");
        setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [momentFrameIndex]);

  const updateDrawings = useCallback(
    (update: (current: Drawing[]) => Drawing[]) => {
      setDrawings(update);
      setChangeCount((count) => count + 1);
    },
    [],
  );

  // Save after every change (not after loading, when the count is still 0)
  useEffect(() => {
    if (changeCount === 0) return;
    latestChange.current = changeCount;
    const thisChange = changeCount;

    saveQueue.current = saveQueue.current.then(async () => {
      setStatus("saving");
      try {
        await saveDrawings(momentFrameIndex, drawings);
        // Only report "saved" if no newer change is waiting in the queue
        if (latestChange.current === thisChange) {
          setStatus("saved");
          setError(null);
        }
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  }, [changeCount, drawings, momentFrameIndex]);

  return { drawings, updateDrawings, loaded, status, error };
}