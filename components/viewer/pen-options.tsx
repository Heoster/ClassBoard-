import React from "react";
import type { BrushType } from "../../types/annotation";

export const PEN_TYPES: ReadonlyArray<{ type: BrushType; label: string }> = [
  { type: "ink", label: "Pen" },
  { type: "calligraphy", label: "Calligraphy" },
  { type: "pencil", label: "Pencil" },
  { type: "marker", label: "Marker" },
  { type: "highlighter", label: "Highlighter" },
];

/** Visible, keyboard-accessible choices in the same panel as colour and width. */
export function PenOptions({ selected, onSelect }: { selected: BrushType; onSelect: (type: BrushType) => void }) {
  return (
    <div className="style-group">
      <span className="style-kicker">Pen type</span>
      <div className="pen-options" role="radiogroup" aria-label="Pen type">
        {PEN_TYPES.map(({ type, label }) => (
          <button key={type} type="button" role="radio" aria-checked={selected === type}
            className={`pen-option ${selected === type ? "is-active" : ""}`} onClick={() => onSelect(type)}>{label}</button>
        ))}
      </div>
    </div>
  );
}
