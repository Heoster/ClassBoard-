import { describe, expect, it } from "vitest";
import { startTouchZoom, updateTouchZoom } from "../lib/viewer/touch-zoom";
import type { Point } from "../types/annotation";

const initial = (): Map<number, Point> => new Map([[1, { x: 0, y: 0 }], [2, { x: 30, y: 0 }], [3, { x: 0, y: 30 }]]);
const frame = { x: 0, y: 0 };

describe("three-finger touch zoom", () => {
  it("does not start with one or two fingers", () => {
    const touches = initial();
    touches.delete(3);
    expect(startTouchZoom(touches, 1, frame)).toBeNull();
    touches.delete(2);
    expect(startTouchZoom(touches, 1, frame)).toBeNull();
  });

  it("zooms and pans using all three fingers and anchors their centroid", () => {
    const touches = initial();
    const gesture = startTouchZoom(touches, 1, frame)!;
    touches.set(1, { x: 5, y: 7 });
    touches.set(2, { x: 65, y: 7 });
    touches.set(3, { x: 5, y: 67 });
    const result = updateTouchZoom(gesture, touches, frame, 0.25, 4)!;
    expect(result.zoom).toBeCloseTo(2);
    expect(result.pan.x).toBeCloseTo(5);
    expect(result.pan.y).toBeCloseTo(7);
    touches.set(3, { x: 5, y: 90 });
    expect(updateTouchZoom(gesture, touches, frame, 0.25, 4)!.zoom).toBeGreaterThan(2);
  });

  it("stops updating when any tracked finger leaves and ignores an extra finger", () => {
    const touches = initial();
    const gesture = startTouchZoom(touches, 1, frame)!;
    touches.set(4, { x: 900, y: 900 });
    expect(updateTouchZoom(gesture, touches, frame, 0.25, 4)!.zoom).toBeCloseTo(1);
    touches.delete(3);
    expect(updateTouchZoom(gesture, touches, frame, 0.25, 4)).toBeNull();
  });

  it("clamps zoom to the supported range", () => {
    const touches = initial();
    const gesture = startTouchZoom(touches, 1, frame)!;
    touches.set(2, { x: 3000, y: 0 });
    touches.set(3, { x: 0, y: 3000 });
    expect(updateTouchZoom(gesture, touches, frame, 0.25, 4)!.zoom).toBe(4);
    touches.set(2, { x: 0, y: 0 });
    touches.set(3, { x: 0, y: 0 });
    expect(updateTouchZoom(gesture, touches, frame, 0.25, 4)!.zoom).toBe(0.25);
  });
});
