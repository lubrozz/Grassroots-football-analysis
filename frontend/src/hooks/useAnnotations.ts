import { useCallback, useEffect, useRef, useState } from "react";
import { getAnnotations, saveAnnotations } from "../api";
import type { Annotations, Drawing } from "../types";

export type SaveStatus = "loading" | "saved" | "saving" | "error";

const EMPTY: Annotations = { drawings: [], team_overrides: {}, player_names: {} };

/**
 * Everything the coach adds to one moment: loaded from the backend, and saved
 * again after every change. Each part is changed with its own update function,
 * which works like a state setter.
 */
export function useAnnotations(momentFrameIndex: number) {
  const [annotations, setAnnotations] = useState<Annotations>(EMPTY);
  const [status, setStatus] = useState<SaveStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false); // Editing before loading would overwrite the saved annotations
  const [changeCount, setChangeCount] = useState(0); // Number of edits by the coach

  // Saves run one after another, so an older save can never overwrite a newer one
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const latestChange = useRef(0);

  // Load the saved annotations
  useEffect(() => {
    let cancelled = false;
    getAnnotations(momentFrameIndex)
      .then((saved) => {
        if (cancelled) return;
        setAnnotations(saved);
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

  /** Changes the annotations and counts it as an edit, so they get saved. */
  const update = useCallback((change: (current: Annotations) => Annotations) => {
    setAnnotations(change);
    setChangeCount((count) => count + 1);
  }, []);

  const updateDrawings = useCallback(
    (change: (current: Drawing[]) => Drawing[]) =>
      update((current) => ({ ...current, drawings: change(current.drawings) })),
    [update],
  );

  /** Sets the team of a track; undefined removes the correction (back to automatic). */
  const setTeamOverride = useCallback(
    (trackId: number, team: number | null | undefined) =>
      update((current) => {
        const overrides = { ...current.team_overrides };
        if (team === undefined) delete overrides[trackId];
        else overrides[trackId] = team;
        return { ...current, team_overrides: overrides };
      }),
    [update],
  );

  /** Gives a track a squad player's name; undefined removes the name. */
  const setPlayerName = useCallback(
    (trackId: number, squadPlayerId: string | undefined) =>
      update((current) => {
        const names = { ...current.player_names };
        if (squadPlayerId === undefined) delete names[trackId];
        else names[trackId] = squadPlayerId;
        return { ...current, player_names: names };
      }),
    [update],
  );

  // Save after every change (not after loading, when the count is still 0)
  useEffect(() => {
    if (changeCount === 0) return;
    latestChange.current = changeCount;
    const thisChange = changeCount;

    saveQueue.current = saveQueue.current.then(async () => {
      setStatus("saving");
      try {
        await saveAnnotations(momentFrameIndex, annotations);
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
  }, [changeCount, annotations, momentFrameIndex]);

  return {
    drawings: annotations.drawings,
    teamOverrides: annotations.team_overrides,
    playerNames: annotations.player_names,
    updateDrawings,
    setTeamOverride,
    setPlayerName,
    loaded,
    status,
    error,
  };
}