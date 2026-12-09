import { describe, expect, it } from "vitest";
import { calligraphyWidth, isStrokeTap, strokePath } from "../lib/annotations/strokes";

describe("freehand strokes", () => {
  it("keeps a small closed loop on a large display instead of treating it as a tap", () => {
    const loop = [{ x: .5, y: .5 }, { x: .505, y: .49 }, { x: .51, y: .5 }, { x: .505, y: .51 }, { x: .5, y: .5 }];
    expect(isStrokeTap(loop, { width: 2000, height: 1200 })).toBe(false);
    expect(strokePath(loop)).toBe("M 500 500 L 505 490 L 510 500 L 505 510 L 500 500");
  });
  it("recognizes a real tap in screen pixels, including at different zoom levels", () => {
    const points = [{ x: .5, y: .5 }, { x: .5005, y: .5005 }];
    expect(isStrokeTap(points, { width: 1000, height: 1000 })).toBe(true);
    expect(isStrokeTap(points, { width: 6000, height: 6000 })).toBe(false);
  });
  it("retains short lines and makes single-point strokes visible", () => {
    expect(isStrokeTap([{ x: 0, y: 0 }, { x: .005, y: 0 }], { width: 1000, height: 500 })).toBe(false);
    expect(strokePath([{ x: .2, y: .3 }])).toContain("l 0.01 0");
  });
  it("uses different widths for different calligraphy directions", () => {
    const a = { x: 0, y: 0 };
    expect(calligraphyWidth(a, { x: 1, y: 1 }, 8)).toBeCloseTo(2);
    expect(calligraphyWidth(a, { x: 1, y: -1 }, 8)).toBeCloseTo(8);
  });
});
