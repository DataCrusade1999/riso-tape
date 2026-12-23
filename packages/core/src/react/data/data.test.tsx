// Data primitives (DESIGN.md 14.3, board G6): PatternDefs, Swatch and Legend.
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import tokens from "../../../../../tokens/tokens.json";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Legend } from "./legend";
import { PatternDefs } from "./pattern-defs";
import { DATA_SCREENS, DATA_SLOTS, SCREEN, screenFill } from "./screens";
import { Swatch } from "./swatch";

const px = (t: { $value: { value: number } }) => t.$value.value;

describe("screens", () => {
  test("the numbers match the pattern tokens", () => {
    const p = tokens.pattern;
    expect(SCREEN).toEqual({
      pitch: px(p.pitch),
      line: px(p.hatch.line),
      forward: p.hatch["angle-forward-deg"].$value,
      back: p.hatch["angle-back-deg"].$value,
      dot: px(p.dot.radius),
      other: px(p.dot["other-radius"]),
    });
  });

  test("every slot has its data role in every shipped theme", () => {
    for (const theme of ["light", "bands", "gazette"] as const) {
      const data = tokens.color[theme].data as Record<string, unknown>;
      for (const slot of DATA_SLOTS) expect(data[`cat-${slot}`], `${theme} cat-${slot}`).toBeDefined();
    }
  });

  test("screenFill: the solid ink, a screen or Other from the named PatternDefs", () => {
    expect(screenFill(3)).toBe("var(--rt-color-data-cat-3)");
    expect(screenFill(3, "hatch")).toBe("url(#rt-screen-3-hatch)");
    expect(screenFill(1, "hatch-back", "results")).toBe("url(#results-1-hatch-back)");
    expect(screenFill("other")).toBe("url(#rt-screen-other)");
  });
});

describe("PatternDefs", () => {
  test("defines a hatch, back hatch, cross and dot screen for every ink, and Other", () => {
    const { container } = render(<PatternDefs />);
    const ids = [...container.querySelectorAll("pattern")].map((p) => p.id);
    expect(ids).toHaveLength((DATA_SLOTS.length + 2) * DATA_SCREENS.length + 1);
    for (const slot of [...DATA_SLOTS, "plain", "plain-2"]) for (const s of DATA_SCREENS) expect(ids).toContain(`rt-screen-${slot}-${s}`);
    expect(ids).toContain("rt-screen-other");
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("class")).toBe("rt-pattern-defs");
  });

  test("the two hatches run in opposite directions; dots and Other are not turned", () => {
    const { container } = render(<PatternDefs prefix="r" />);
    const turn = (id: string) => container.querySelector(`#${id}`)!.getAttribute("patternTransform");
    expect(turn("r-2-hatch")).toBe("rotate(45)");
    expect(turn("r-2-hatch-back")).toBe("rotate(135)");
    expect(turn("r-2-cross")).toBe("rotate(45)");
    expect(turn("r-2-dots")).toBeNull();
    expect(turn("r-other")).toBeNull();
    expect(container.querySelectorAll("#r-2-cross rect")).toHaveLength(3);
  });

  test("screens sit on raised paper in the slot's ink; Other is carbon dots", () => {
    const { container } = render(<PatternDefs prefix="r" />);
    const fills = (id: string) => [...container.querySelectorAll(`#${id} > *`)].map((el) => (el as SVGElement).style.fill);
    expect(fills("r-5-hatch")).toEqual(["var(--rt-gazette-raised)", "var(--rt-color-data-cat-5)"]);
    expect(fills("r-5-dots")).toEqual(["var(--rt-gazette-raised)", "var(--rt-color-data-cat-5)"]);
    expect(fills("r-other")).toEqual(["var(--rt-gazette-raised)", "var(--rt-gazette-carbon)"]);
    expect(container.querySelector("#r-5-dots circle")!.getAttribute("r")).toBe("1.25");
    expect(container.querySelector("#r-other circle")!.getAttribute("r")).toBe("1");
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<PatternDefs />);
    unmount();
  });
});

describe("Swatch", () => {
  test("a solid slot fills with its ink and needs no pattern", () => {
    const { container } = render(<Swatch slot={4} />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("data-slot")).toBe("4");
    expect(svg.querySelector("pattern")).toBeNull();
    expect((svg.querySelector(".rt-swatch__chip") as SVGElement).style.fill).toBe("var(--rt-color-data-cat-4)");
  });

  test("a screened slot and Other carry their own pattern, with ids unique per swatch", () => {
    const { container } = render(
      <>
        <Swatch slot={1} screen="hatch" />
        <Swatch slot={1} screen="hatch" />
        <Swatch slot="other" screen="dots" />
      </>,
    );
    const ids = [...container.querySelectorAll("pattern")].map((p) => p.id);
    expect(new Set(ids).size).toBe(3);
    const chips = [...container.querySelectorAll(".rt-swatch__chip")] as SVGElement[];
    chips.forEach((chip, i) => expect(chip.style.fill.replace(/"/g, "")).toBe(`url(#${ids[i]})`));
    for (const id of ids) expect(id).toMatch(/^rt-swatch-[\w-]+$/);
    // Other ignores a screen: it is always the carbon dots.
    expect(container.querySelectorAll("svg")[2]!.hasAttribute("data-screen")).toBe(false);
    expect(container.querySelectorAll("svg")[2]!.querySelector("pattern")!.hasAttribute("patternTransform")).toBe(false);
  });

  test("hydrates cleanly with a screen", async () => {
    const { unmount } = await expectCleanHydration(<Swatch slot={7} screen="cross" />);
    unmount();
  });
});

describe("Legend", () => {
  const items = [
    { label: "Party A", slot: 1 },
    { label: "Allies of A", slot: 1, screen: "hatch" },
    { label: "Party B", slot: 2 },
    { label: "Allies of B", slot: 2, screen: "hatch-back" },
    { label: "Others", slot: "other" },
  ] as const;

  test("a word and a swatch per series, as a list", async () => {
    const { container } = render(<Legend items={items} aria-label="Groups" className="mine" />);
    const list = screen.getByRole("list", { name: "Groups" });
    expect(list.className).toBe("rt-legend mine");
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((r) => r.textContent)).toEqual(items.map((i) => i.label));
    expect(rows.map((r) => r.querySelector(".rt-swatch")!.getAttribute("data-slot"))).toEqual(["1", "1", "2", "2", "other"]);
    expect(rows[3]!.querySelector(".rt-swatch")!.getAttribute("data-screen")).toBe("hatch-back");
    await expectNoA11yViolations(container);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<Legend items={items} />);
    unmount();
  });
});
