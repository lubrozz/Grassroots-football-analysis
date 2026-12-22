import type { SaveStatus } from "../hooks/useDrawings";
import type { ShapeKind } from "../types";
import styles from "./DrawingTools.module.css";

export type Tool = "select" | ShapeKind; // Each shape tool draws its own kind

interface DrawingToolsProps {
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  drawingCount: number; // Drawings on the frame shown now
  onUndo: () => void;
  onClear: () => void;
  saveStatus: SaveStatus;
  saveError: string | null;
}

const SAVE_TEXT: Record<SaveStatus, string> = {
  loading: "Loading drawings…",
  saving: "Saving…",
  saved: "All drawings saved",
  error: "Not saved",
};

const TOOLS: { tool: Tool; label: string; title: string }[] = [
  { tool: "select", label: "Select", title: "Click players to select them" },
  { tool: "arrow", label: "↗ Arrow", title: "Drag to draw an arrow" },
  { tool: "line", label: "╱ Line", title: "Drag to draw a line" },
  { tool: "area", label: "◯ Area", title: "Drag to mark an area" },
];

/** Picks what a click or drag on the paused frame does, and undoes drawings. */
export default function DrawingTools({
  tool,
  onToolChange,
  drawingCount,
  onUndo,
  onClear,
  saveStatus,
  saveError,
}: DrawingToolsProps) {
  return (
    <div className={styles.tools} role="toolbar" aria-label="Drawing tools">
      {TOOLS.map((option) => (
        <button
          key={option.tool}
          type="button"
          title={option.title}
          aria-pressed={tool === option.tool}
          className={tool === option.tool ? styles.active : undefined}
          onClick={() => onToolChange(option.tool)}
        >
          {option.label}
        </button>
      ))}
      <span className={styles.separator} />
      <button type="button" onClick={onUndo} disabled={drawingCount === 0}>
        Undo
      </button>
      <button type="button" onClick={onClear} disabled={drawingCount === 0}>
        Clear frame
      </button>
      <span
        className={
          saveStatus === "error" ? styles.saveError : styles.saveStatus
        }
        title={saveError ?? undefined}
      >
        {SAVE_TEXT[saveStatus]}
        {saveError && `: ${saveError}`}
      </span>
    </div>
  );
}
