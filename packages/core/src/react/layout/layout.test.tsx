// Layout primitives (plan 3.1): class, attribute and custom-property output. The real layout
// (columns, margins, ceiling) is checked by Playwright on the built Storybook.
import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Grid, GridItem } from "./grid";
import { Measure } from "./measure";
import { Page } from "./page";
import { Section } from "./section";
import { NAMED_SPANS, spanVars, TRACK_MIN, trackValue } from "./spans";
import { WrapList, WrapListItem } from "./wrap-list";
import tokens from "../../../../../tokens/tokens.json";


describe("Page", () => {
  test("renders the frame and the content box, with the ceiling on by default", () => {
    const { container } = render(<Page data-testid="p">x</Page>);
    const page = container.firstElementChild as HTMLElement;
    expect(page.tagName).toBe("DIV");
    expect(page.className).toBe("rt-page");
    expect(page.hasAttribute("data-ceiling")).toBe(false);
    expect(page.hasAttribute("data-bottom-bar")).toBe(false);
    expect(page.firstElementChild?.className).toBe("rt-page__box");
    expect(page.textContent).toBe("x");
  });

  test("as main, without the ceiling, with a bottom bar, and passes className and props through", () => {
    const { container } = render(<Page as="main" ceiling={false} bottomBar className="site" id="top" />);
    const page = container.firstElementChild as HTMLElement;
    expect(page.tagName).toBe("MAIN");
    expect(page.className).toBe("rt-page site");
    expect(page.id).toBe("top");
    expect(page.getAttribute("data-ceiling")).toBe("false");
    expect(page.hasAttribute("data-bottom-bar")).toBe(true);
  });
});

describe("Section", () => {
  test("has the gap by default and drops it with gap={false}", () => {
    const { container } = render(
      <>
        <Section aria-label="a" />
        <Section aria-label="b" gap={false} />
      </>,
    );
    const [a, b] = Array.from(container.querySelectorAll("section"));
    expect(a?.hasAttribute("data-gap")).toBe(true);
    expect(b?.hasAttribute("data-gap")).toBe(false);
    expect(a?.className).toBe("rt-section");
  });
});

describe("Grid and GridItem", () => {
  test("a number or a named span sets --_span-md only", () => {
    expect(spanVars(6)).toEqual({ "--_span-md": 6 });
    expect(spanVars("main")).toEqual({ "--_span-md": 7 });
    expect(spanVars(undefined)).toEqual({});
  });

  test("a per-breakpoint span sets one property per breakpoint given", () => {
    expect(spanVars({ md: 12, lg: 6, xl: "main" })).toEqual({ "--_span-md": 12, "--_span-lg": 6, "--_span-xl": 7 });
  });

  test("named spans match DESIGN.md 2.10", () => {
    expect(NAMED_SPANS).toEqual({ full: 12, wide: 8, main: 7, side: 5, rail: 4, third: 4, quarter: 3 });
  });

  test("renders the spans and start as inline custom properties, keeping the caller's style", () => {
    const { container } = render(
      <Grid as="ul">
        <GridItem as="li" span={{ md: 12, lg: 6 }} start={2} style={{ color: "red" }}>
          a
        </GridItem>
      </Grid>,
    );
    const grid = container.firstElementChild as HTMLElement;
    const item = grid.firstElementChild as HTMLElement;
    expect(grid.tagName).toBe("UL");
    expect(grid.className).toBe("rt-grid");
    expect(item.tagName).toBe("LI");
    expect(item.className).toBe("rt-grid__item");
    expect(item.style.getPropertyValue("--_span-md")).toBe("12");
    expect(item.style.getPropertyValue("--_span-lg")).toBe("6");
    expect(item.style.getPropertyValue("--_span-xl")).toBe("");
    expect(item.style.getPropertyValue("--_start")).toBe("2");
    expect(item.style.color).toBe("red");
  });
});

describe("list roles", () => {
  test("WrapList and a list Grid keep role=list (WebKit drops it with list-style none); a div Grid has none", () => {
    const { container } = render(
      <>
        <WrapList trackMin="card"><WrapListItem>a</WrapListItem></WrapList>
        <Grid as="ul"><GridItem as="li">b</GridItem></Grid>
        <Grid>c</Grid>
      </>,
    );
    expect(container.querySelector("ul.rt-wrap-list")?.getAttribute("role")).toBe("list");
    expect(container.querySelector("ul.rt-grid")?.getAttribute("role")).toBe("list");
    expect(container.querySelector("div.rt-grid")?.hasAttribute("role")).toBe(false);
  });
});

describe("Measure", () => {
  test("68ch by default, 60 and 64 by attribute", () => {
    const { container } = render(
      <>
        <Measure />
        <Measure max={60} />
        <Measure max={64} />
      </>,
    );
    const [a, b, c] = Array.from(container.children);
    expect(a?.hasAttribute("data-max")).toBe(false);
    expect(b?.getAttribute("data-max")).toBe("60");
    expect(c?.getAttribute("data-max")).toBe("64");
  });
});

describe("WrapList", () => {
  test("every named track is a layout.track-min token", () => {
    for (const [key, token] of Object.entries(TRACK_MIN)) {
      expect(tokens.layout["track-min"][token], `trackMin "${key}"`).toBeDefined();
      expect(trackValue(key as keyof typeof TRACK_MIN)).toBe(`var(--rt-layout-track-min-${token})`);
    }
    expect(Object.keys(TRACK_MIN).length).toBe(Object.keys(tokens.layout["track-min"]).filter((k) => !k.startsWith("$")).length);
  });

  test("sets the track and an optional px gap as custom properties; items are containers", () => {
    const { container } = render(
      <>
        <WrapList trackMin="tool" aria-label="tools">
          <WrapListItem>a</WrapListItem>
        </WrapList>
        <WrapList trackMin={250} gap={12} aria-label="other" />
      </>,
    );
    const [a, b] = Array.from(container.querySelectorAll("ul"));
    expect(a?.style.getPropertyValue("--_track")).toBe("var(--rt-layout-track-min-tool-row)");
    expect(a?.style.getPropertyValue("--_list-gap")).toBe("");
    expect(a?.querySelector("li")?.className).toBe("rt-wrap-list__item");
    expect(b?.style.getPropertyValue("--_track")).toBe("250px");
    expect(b?.style.getPropertyValue("--_list-gap")).toBe("12px");
  });
});

const composition = (
  <Page as="main">
    <Section aria-labelledby="h" gap={false}>
      <h1 id="h">Tools</h1>
      <Grid>
        <GridItem span={{ md: 12, lg: 6, xl: "main" }}>
          <Measure>
            <p>Prose</p>
          </Measure>
        </GridItem>
        <GridItem span={{ md: 12, lg: 6, xl: "side" }} as="aside" aria-label="Status">
          side
        </GridItem>
      </Grid>
      <WrapList trackMin="tool" aria-label="Tool list">
        <WrapListItem>one</WrapListItem>
        <WrapListItem>two</WrapListItem>
      </WrapList>
    </Section>
  </Page>
);

test("a page composition has no axe violations", async () => {
  const { container } = render(composition);
  await expectNoA11yViolations(container);
});

test("a page composition renders on the server and hydrates cleanly", async () => {
  const { unmount } = await expectCleanHydration(composition);
  unmount();
});
