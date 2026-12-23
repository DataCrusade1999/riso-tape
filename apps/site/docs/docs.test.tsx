// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import * as kit from "@datacrusade1999/riso-tape/react";
import { tokens } from "@datacrusade1999/riso-tape/tokens";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../test/axe";
import { ComponentPage } from "./component-page";
import { BACKGROUNDS } from "./backgrounds";
import { DATA, ratio, ROLES, type Scheme } from "./colour";
import { COMPONENTS } from "./components";
import { contrast } from "./contrast";
import { DocsPage } from "./docs-page";
import { EXAMPLES } from "./examples";
import { Changelog, GUIDES } from "./guides";
import { PAGES } from "./pages";
import { FACES } from "./type";

const here = import.meta.dirname;

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true });
});

describe("the page list", () => {
  it("has a page for every public component, and no page for one that is gone", () => {
    const exported = Object.entries(kit)
      .filter(([name, value]) => /^[A-Z][a-z]/.test(name) && (typeof value === "function" || typeof value === "object"))
      .map(([name]) => name);
    expect(COMPONENTS.flatMap((c) => c.covers).sort()).toEqual(exported.sort());
  });

  it("has one example for each component page", () => {
    const files = readdirSync(join(here, "examples")).filter((f) => f.endsWith(".tsx")).map((f) => f.replace(".tsx", ""));
    expect(files.sort()).toEqual(COMPONENTS.map((c) => c.slug).sort());
    expect(Object.keys(EXAMPLES).sort()).toEqual(files.sort());
  });

  it("uses each address once, and links only to pages that exist", () => {
    const hrefs = PAGES.map((p) => p.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    const text = COMPONENTS.flatMap((c) => [...c.use, ...c.instead]).join("\n") + readFileSync(join(here, "guides.tsx"), "utf8");
    const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(([, slug]) => `/docs/${slug}/`);
    expect(links.length).toBeGreaterThan(20);
    for (const link of links) expect(hrefs).toContain(link);
  });
});

describe("a component page", () => {
  it.each(COMPONENTS.map((c) => [c.slug, c] as const))("%s: shows its example, that example's code and its Storybook page", async (slug, doc) => {
    const { container } = render(
      <DocsPage href={`/docs/${slug}/`}>
        <ComponentPage doc={doc} />
      </DocsPage>,
    );
    expect(screen.getByRole("heading", { level: 1, name: doc.name })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: `${slug}.tsx` })).toHaveTextContent('from "@datacrusade1999/riso-tape/react"');
    expect(screen.getByRole("link", { name: `Open ${doc.name} in Storybook` })).toHaveAttribute("href", `/storybook/?path=/docs/${doc.story}--docs`);
    await expectNoA11yViolations(container);
  });
});

describe("the changelog", () => {
  it("shows each version with its date, and links a change to its pull request", async () => {
    const { container } = render(
      <main>
        <Changelog all={[{ version: "0.6.0", date: "2026-12-23", sections: [{ title: "Features", items: ["dark Bands (#338)", "`dot` is 2px"] }] }]} />
      </main>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "0.6.0" })).toBeInTheDocument();
    expect(screen.getByText("23 December 2026")).toHaveAttribute("dateTime", "2026-12-23");
    expect(screen.getByRole("link", { name: "#338" })).toHaveAttribute("href", "https://github.com/DataCrusade1999/riso-tape/pull/338");
    expect(screen.getByText("dot").tagName).toBe("CODE");
    await expectNoA11yViolations(container);
  });
});

describe("the examples", () => {
  it("leave the focus where it was", () => {
    const { Example } = EXAMPLES.states!;
    render(<Example />);
    expect(document.body).toHaveFocus();
  });

  it.each(["live-chart", "live-log"])("%s reads the same in every time zone, so the server's text and the browser's agree", (slug) => {
    expect(EXAMPLES[slug]!.source).not.toMatch(/new Date\(\d/);
  });
});

describe("a guide", () => {
  it.each(GUIDES.map((g) => [g.slug, g] as const))("%s has no axe violations and marks itself in the menu", async (slug, { Body, name }) => {
    const { container } = render(
      <DocsPage href={`/docs/${slug}/`}>
        <Body />
      </DocsPage>,
    );
    const menu = screen.getByRole("navigation", { name: "Docs" });
    for (const link of within(menu).getAllByRole("link", { name, hidden: true })) expect(link).toHaveAttribute("aria-current", "page");
    await expectNoA11yViolations(container);
  });

  it("prints the contrast the spec has", () => {
    expect(contrast("#1d2340", "#f1f2ee")).toBeCloseTo(13.66, 1);
    expect(contrast("#00558a", "#f1f2ee")).toBeCloseTo(7, 1);
  });

  it("shows every display face, at its least size or more (#389)", () => {
    expect(new Set([...FACES.map((f) => f.least), "sixtyfour"])).toEqual(new Set(Object.keys(tokens["display-face"])));
  });

  describe("the backgrounds (#378)", () => {
    it("gives code that has everything the sample wears", () => {
      for (const { name, theme, attributes, code } of BACKGROUNDS)
        for (const [attribute, value] of Object.entries(attributes)) {
          // Overprint in the light, on paper, is what a page has already.
          if (theme === "overprint" && (value === "light" || value === "paper")) continue;
          expect(code, name).toContain(`${attribute}="${value}"`);
        }
    });

    const css = ["grounds", "tokens"].map((file) => readFileSync(createRequire(import.meta.url).resolve(`@datacrusade1999/riso-tape/css/${file}.css`), "utf8")).join("");

    it("are all on the page: every ground, dark page and Gazette page in the package's CSS", () => {
      const { container } = render(<>{GUIDES.find((g) => g.slug === "themes")!.Body({})}</>);
      const names = (attribute: string) => new Set([...css.matchAll(new RegExp(`${attribute}="([\\w-]+)"`, "g"))].map((m) => m[1]!));
      for (const attribute of ["data-rt-ground", "data-rt-night", "data-rt-page"] as const) {
        const shown = [...BACKGROUNDS.map((b) => b.attributes[attribute]), ...[...container.querySelectorAll(`.docs-sample[${attribute}]`)].map((el) => el.getAttribute(attribute))];
        expect(names(attribute).size, attribute).toBeGreaterThan(5);
        expect([...names(attribute)].filter((name) => !shown.includes(name)), attribute).toEqual([]);
      }
    });

    it("have the contrast each pair needs", () => {
      expect(BACKGROUNDS.flatMap((b) => b.contrast.filter(([, needs, has]) => has < needs).map((pair) => [b.name, ...pair]))).toEqual([]);
    });

    it("can be picked, and the line to copy follows", () => {
      render(<>{GUIDES.find((g) => g.slug === "themes")!.Body({})}</>);
      expect(screen.getByRole("radio", { name: "Paper" })).toBeChecked();
      fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
      expect(screen.getByRole("radio", { name: "Night stock" })).toBeChecked();
      fireEvent.click(screen.getByRole("radio", { name: "Orchid ink" }));
      expect(screen.getByText('<html data-theme="dark" data-rt-night="orchid-ink">')).toBeInTheDocument();
      expect(screen.getByRole("table", { name: "Contrast on Orchid ink" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("radio", { name: "Gazette" }));
      expect(screen.getByRole("radio", { name: "Banknote emerald" })).toBeChecked();
    });
  });

  describe.each(Object.keys(tokens.color) as Scheme[])("Colour, %s", (scheme) => {
    const { data = {}, ...groups } = tokens.color[scheme] as Record<string, object | string>;

    it("has every role of the theme, and every data fill (#388)", () => {
      const roles = Object.entries(groups).flatMap(([group, value]) => (typeof value === "string" ? group : Object.keys(value).map((name) => `${group}.${name}`)));
      expect(ROLES.map((r) => r.role).toSorted()).toEqual(roles.toSorted());
      const fills = Object.keys(data).filter((name) => !name.startsWith("on-"));
      if (fills.length) expect(DATA.flatMap((d) => d.rows.map((r) => r.fill)).toSorted()).toEqual(fills.toSorted());
    });

    it.each(ROLES.filter((r) => r.text).map((r) => [r.role, r] as const))("%s reads as text", (_, role) => {
      expect(ratio(scheme, role)).toBeGreaterThanOrEqual(4.5);
    });
  });
});
