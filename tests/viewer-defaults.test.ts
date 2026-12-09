import { describe, expect, it } from "vitest";
import { DEFAULT_BOARD_BACKGROUND, DEFAULT_BOARD_TOOL, DEFAULT_PEN_COLOR } from "../lib/viewer/defaults";

describe("new board defaults", () => {
  it("starts with a white pen on the charcoal blank canvas", () => {
    expect(DEFAULT_BOARD_TOOL).toBe("ink");
    expect(DEFAULT_PEN_COLOR).toBe("#ffffff");
    expect(DEFAULT_BOARD_BACKGROUND).toBe("#111214");
  });
});
