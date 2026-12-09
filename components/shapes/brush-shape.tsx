"use client";

import type { ShapeComponentProps } from "./types";

import { calligraphyWidth, strokePath } from "../../lib/annotations/strokes";

export function BrushShape({ annotation, selected, onPointerDown }: ShapeComponentProps) {
  const rot = annotation.rotation ?? 0;
  const cx = (annotation.x + annotation.width / 2) * 1000;
  const cy = (annotation.y + annotation.height / 2) * 1000;

  const points = annotation.points ?? [];
  const pathData = strokePath(points);

  const color = annotation.style.color || "#2563eb";
  const strokeWidth = annotation.style.strokeWidth ?? 3;
  const opacity = annotation.style.opacity ?? 1;

  const commonProps = {
    className: selected ? "annotation selected" : "annotation",
    onPointerDown: (e: React.PointerEvent) => onPointerDown(e, annotation),
    transform: rot ? `rotate(${rot} ${cx} ${cy})` : undefined,
  };

  switch (annotation.type) {
    case "highlighter":
      return (
        <path
          d={pathData}
          stroke={color}
          strokeWidth={Math.max(strokeWidth, 14)}
          fill="none"
          opacity={Math.min(opacity, 0.45)}
          strokeLinecap="square"
          strokeLinejoin="miter"
          style={{ mixBlendMode: "multiply" }}
          {...commonProps}
        />
      );

    case "calligraphy":
      return (
        <g opacity={opacity} {...commonProps}>
          {points.length < 2 ? <path d={pathData} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" fill="none" /> :
            points.slice(1).map((p, i) => (
              <path key={i} d={strokePath([points[i], p])} stroke={color}
                strokeWidth={calligraphyWidth(points[i], p, strokeWidth)}
                strokeLinecap="round" fill="none" />
            ))}
        </g>
      );

    case "marker":
      return <path d={pathData} stroke={color} strokeWidth={strokeWidth} fill="none" opacity={opacity} strokeLinecap="square" strokeLinejoin="round" {...commonProps} />;
    case "pencil":
      return <path d={pathData} stroke={color} strokeWidth={strokeWidth} fill="none" opacity={opacity * 0.65} strokeLinecap="round" strokeLinejoin="round" {...commonProps} />;

    case "ink":
    default:
      return (
        <path
          d={pathData}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          opacity={opacity}
          strokeLinecap="round"
          strokeLinejoin="round"
          {...commonProps}
        />
      );
  }
}
