import styles from "./DrawingTools.module.css";

export type Tool = "select" | "arrow";

interface DrawingToolsProps {
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  drawingCount: number; // Drawings on the frame shown now
  onUndo: () => void;
  onClear: () => void;
}

const TOOLS: { tool: Tool; label: string; title: string }[] = [
  { tool: "select", label: "Select", title: "Click players to select them" },
  { tool: "arrow", label: "↗ Arrow", title: "Drag to draw an arrow" },
];

/** Picks what a click or drag on the paused frame does, and undoes drawings. */
export default function DrawingTools({
  tool,
  onToolChange,
  drawingCount,
  onUndo,
  onClear,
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
    </div>
  );
}
