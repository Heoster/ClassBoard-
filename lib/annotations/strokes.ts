import type { Point } from "../../types/annotation";
import { bounds, type PageSize } from "./geometry";

/** A tap is measured on screen, not as a percentage of the slide. */
export function isStrokeTap(points: Point[], page: PageSize): boolean {
  const box = bounds(points);
  return box.width * page.width <= 2 && box.height * page.height <= 2;
}

/** Preserve the sampled points: midpoint averaging can collapse small loops. */
export function strokePath(points: Point[]): string {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x * 1000} ${points[0].y * 1000} l 0.01 0`;
  return points.map((p, i) => `${i ? "L" : "M"} ${p.x * 1000} ${p.y * 1000}`).join(" ");
}

/** Width of a fixed 45-degree broad nib projected across the stroke direction. */
export function calligraphyWidth(a: Point, b: Point, width: number): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (!length) return width;
  const across = Math.abs((dx - dy) / (length * Math.SQRT2));
  return width * (0.25 + 0.75 * across);
}
