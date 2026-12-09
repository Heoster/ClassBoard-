import type { Point } from "../../types/annotation";

/** A touch zoom tracks three stable pointer IDs until any one is lifted. */
export type TouchZoomGesture = {
  ids: [number, number, number];
  startSpread: number;
  startCenter: Point;
  startZoom: number;
  startPan: Point;
};

function geometry(points: [Point, Point, Point]) {
  const center = {
    x: (points[0].x + points[1].x + points[2].x) / 3,
    y: (points[0].y + points[1].y + points[2].y) / 3,
  };
  const spread = points.reduce((sum, point) => sum + Math.hypot(point.x - center.x, point.y - center.y), 0) / 3;
  return { center, spread };
}

export function startTouchZoom(touches: ReadonlyMap<number, Point>, zoom: number, pan: Point): TouchZoomGesture | null {
  const entries = [...touches.entries()];
  if (entries.length < 3) return null;
  const [a, b, c] = entries;
  const { center, spread } = geometry([a[1], b[1], c[1]]);
  return { ids: [a[0], b[0], c[0]], startCenter: center, startSpread: Math.max(spread, 1), startZoom: zoom, startPan: { ...pan } };
}

export function updateTouchZoom(gesture: TouchZoomGesture, touches: ReadonlyMap<number, Point>, frameCenter: Point, minZoom: number, maxZoom: number): { zoom: number; pan: Point } | null {
  const [a, b, c] = gesture.ids.map(id => touches.get(id));
  if (!a || !b || !c) return null;
  const { center, spread } = geometry([a, b, c]);
  const zoom = Math.min(maxZoom, Math.max(minZoom, gesture.startZoom * spread / gesture.startSpread));
  const scale = zoom / gesture.startZoom;
  return {
    zoom,
    pan: {
      x: center.x - frameCenter.x - scale * (gesture.startCenter.x - frameCenter.x - gesture.startPan.x),
      y: center.y - frameCenter.y - scale * (gesture.startCenter.y - frameCenter.y - gesture.startPan.y),
    },
  };
}
