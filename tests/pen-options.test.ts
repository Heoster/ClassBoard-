import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PenOptions } from "../components/viewer/pen-options";

describe("pen options", () => {
  it("renders all pen types visibly with the selected type announced", () => {
    const html = renderToStaticMarkup(createElement(PenOptions, { selected: "ink", onSelect: () => {} }));
    for (const label of ["Pen", "Calligraphy", "Pencil", "Marker", "Highlighter"]) {
      expect(html).toContain(`>${label}</button>`);
    }
    expect(html).toContain('role="radiogroup" aria-label="Pen type"');
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-checked="true"[^>]*>Pen<\/button>/);
  });

  it("reflects another selected pen type", () => {
    const html = renderToStaticMarkup(createElement(PenOptions, { selected: "marker", onSelect: () => {} }));
    expect(html).toMatch(/aria-checked="true"[^>]*>Marker<\/button>/);
  });
});
