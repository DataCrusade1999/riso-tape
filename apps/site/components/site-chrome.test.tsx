// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../test/axe";
import type { SiteTheme } from "../lib/themes";
import { GettingStarted } from "./getting-started";
import { SiteChrome, SiteFrame } from "./site-chrome";

describe("the theme menu", () => {
  // On a ground, a link without a class takes the ground's link ink; the menu is paper.
  it("gives its links a class, so a page ground doesn't recolour them", () => {
    render(<SiteChrome theme="gazette">x</SiteChrome>);
    for (const item of within(screen.getByRole("navigation", { name: "Theme" })).getAllByRole("link")) expect(item).toHaveClass("rt-menu__item");
  });

  const menu = () => document.querySelector<HTMLDetailsElement>(".site-look__themes")!;
  it("names the theme, and closes on Escape, on a press elsewhere and when the focus leaves (#422)", () => {
    document.documentElement.dataset.theme = "bands";
    render(<SiteChrome theme="bands">x</SiteChrome>);
    const button = menu().querySelector("summary")!;
    expect(button).toHaveTextContent("Theme: ");
    const link = within(menu()).getByRole("link", { name: "Gazette" });
    menu().open = true;
    link.focus();
    fireEvent.pointerDown(link);
    expect(menu().open).toBe(true);
    fireEvent.keyDown(link, { key: "Escape" });
    expect(menu().open).toBe(false);
    expect(button).toHaveFocus();
    menu().open = true;
    fireEvent.pointerDown(document.body);
    expect(menu().open).toBe(false);
    menu().open = true;
    screen.getByRole("link", { name: "riso-tape" }).focus();
    expect(menu().open).toBe(false);
    delete document.documentElement.dataset.theme;
  });
});

const THEMES: SiteTheme[] = ["overprint", "bands", "gazette"];

beforeEach(() => {
  // CopyButton falls back to "Select" when there is no clipboard, which jsdom lacks.
  Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true });
});

describe("SiteChrome", () => {
  it.each(["tsx", "css"])("uses the package's own parts, not a copy of their classes (.%s)", (ext) => {
    const source = ["site-chrome", "look-controls"].map((name) => join(import.meta.dirname, `${name}.${ext}`)).filter(existsSync).map((file) => readFileSync(file, "utf8")).join("\n");
    expect(source).not.toMatch(/rt-(link|site-header|segmented)|site-(seg|themes|links|menu)\b/);
  });

  it.each(THEMES)("marks only %s as the current page", (theme) => {
    render(<SiteChrome theme={theme} />);
    const tabs = within(screen.getByRole("navigation", { name: "Theme" })).getAllByRole("link");
    expect(tabs.map((t) => t.textContent)).toEqual(["Overprint", "Bands", "Gazette"]);
    expect(tabs.map((t) => t.getAttribute("href"))).toEqual(["/", "/bands/", "/gazette/"]);
    const current = tabs.filter((t) => t.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent(theme[0].toUpperCase() + theme.slice(1));
    // It carries a tick as well as the colour.
    expect(current[0].querySelector("svg")).not.toBeNull();
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("keeps the themes in their own group, apart from the page links", () => {
    render(<SiteChrome theme="overprint" />);
    const themes = screen.getByRole("navigation", { name: "Theme" });
    const links = screen.getByRole("navigation", { name: "Primary" });
    expect(themes).not.toBe(links);
    expect(themes.contains(links) || links.contains(themes)).toBe(false);
    expect(within(links).getAllByRole("link").map((a) => a.textContent)).toEqual(["Docs", "Editor", "Storybook", "GitHub"]);
    const docs = within(links).getByRole("link", { name: "Docs" });
    expect(docs).toHaveAttribute("href", "/docs/");
    expect(docs.querySelector("svg")).toBeNull();
    expect(within(links).getByRole("link", { name: "Storybook" })).toHaveAttribute("href", "/storybook/");
    expect(within(links).getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/DataCrusade1999/riso-tape");
  });

  it("has no phone bottom bar", () => {
    const { container } = render(<SiteChrome theme="bands" />);
    expect(container.querySelector(".rt-bottom-bar")).toBeNull();
    expect(screen.getAllByRole("navigation", { name: "Primary" })).toHaveLength(1);
  });

  it("keeps two links beside the wordmark on a phone; the footer has them all (#387)", () => {
    render(<SiteChrome theme="overprint" />);
    const left = within(screen.getByRole("navigation", { name: "Primary" })).getAllByRole("listitem").filter((li) => li.dataset.hideOnPhone !== undefined);
    expect(left.map((li) => li.textContent)).toEqual(["Storybook", "GitHub"]);
    for (const name of ["Docs", "Editor", "Storybook", "GitHub"]) expect(within(screen.getByRole("contentinfo")).getByRole("link", { name })).toBeInTheDocument();
  });

  it.each(THEMES)("has one main step in the hero, and samples that lead to the other themes (%s)", (theme) => {
    render(<SiteChrome theme={theme} />);
    const hero = screen.getByRole("region", { name: "riso-tape" });
    expect(within(hero).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["#get-started", "/docs/", "/play/"]);
    expect(document.getElementById("get-started")).not.toBeNull();
    const others = within(screen.getByRole("region", { name: /other two looks/ })).getAllByRole("link");
    expect(others.map((a) => a.textContent)).toEqual(["Overprint", "Bands", "Gazette"].filter((name) => name.toLowerCase() !== theme).map((name) => `See ${name}`));
  });

  it("shows the install command in the hero with a copy button", () => {
    render(<SiteChrome theme="gazette" />);
    const hero = screen.getByRole("region", { name: "riso-tape" });
    expect(within(hero).getByText("npm install @datacrusade1999/riso-tape")).toBeInTheDocument();
    expect(within(hero).getByRole("button", { name: /copy/i })).toBeInTheDocument();
  });

  it("puts the licence in the footer, and no version: the site builds before its release is out", () => {
    render(<SiteChrome theme="overprint" />);
    const footer = screen.getByRole("contentinfo");
    expect(footer).not.toHaveTextContent(/\d+\.\d+\.\d+/);
    expect(footer).toHaveTextContent("MIT");
  });

  it.each(THEMES)("has no axe violations (%s)", async (theme) => {
    const { container } = render(<SiteChrome theme={theme}>{null}</SiteChrome>);
    await expectNoA11yViolations(container);
  });
});

describe("the header's controls", () => {
  const html = document.documentElement;
  beforeEach(() => {
    localStorage.clear();
    delete html.dataset.theme;
    delete html.dataset.scheme;
    delete document.body.dataset.rtGround;
  });

  it("Dark turns a theme's page dark, says so and is remembered (#382)", () => {
    html.dataset.theme = "bands";
    render(<SiteChrome theme="bands" />);
    const dark = screen.getByRole("button", { name: "Dark" });
    expect(dark).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(dark);
    expect(dark).toHaveAttribute("aria-pressed", "true");
    expect(html.dataset).toMatchObject({ theme: "bands", scheme: "dark" });
    expect(Object.fromEntries(Object.entries(localStorage))).toEqual({ "site-dark": "1" });
    fireEvent.click(dark);
    expect(html.dataset.scheme).toBeUndefined();
    expect(Object.fromEntries(Object.entries(localStorage))).toEqual({ "site-dark": "0" });
  });

  it("the switch in the phone's menu is the same Dark (#422)", () => {
    render(<SiteFrame current="docs">x</SiteFrame>);
    fireEvent.click(screen.getByRole("switch", { name: "Dark" }));
    expect(html.dataset.theme).toBe("dark");
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  });

  it("the other looks go dark with the page", () => {
    const { container } = render(<SiteChrome theme="gazette" />);
    html.dataset.theme = "gazette";
    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect([...container.querySelectorAll<HTMLElement>(".site-others__sample")].map((el) => [el.dataset.theme, el.dataset.scheme])).toEqual([["dark", undefined], ["bands", "dark"]]);
  });

  it("Theme themes a page that has no theme of its own, and is remembered (#386)", () => {
    render(<SiteFrame current="docs">x</SiteFrame>);
    expect(screen.getByRole("radio", { name: "Overprint" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Gazette" }));
    expect(screen.getByRole("radio", { name: "Gazette" })).toBeChecked();
    expect(html.dataset.theme).toBe("gazette");
    expect(document.body.dataset.rtGround).toBe("gazette");
    // The header stands over the page, so it has the page's ground too.
    expect(screen.getByRole("banner").dataset.rtGround).toBe("gazette");
    expect(Object.fromEntries(Object.entries(localStorage))).toEqual({ "site-theme": "gazette" });
  });

  it("a page that Back brings as it was left takes what was chosen since, and nothing else (#397)", () => {
    const back = (persisted: boolean) => act(() => void window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted })));
    html.dataset.theme = "bands";
    render(<SiteChrome theme="bands" />);
    localStorage.setItem("site-dark", "1");
    localStorage.setItem("site-theme", "gazette");
    back(false);
    expect(html.dataset.scheme).toBeUndefined();
    back(true);
    expect(html.dataset).toMatchObject({ theme: "bands", scheme: "dark" });
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
    // Back to a theme's own page is going to it, so the next page has its theme (#426).
    expect(localStorage.getItem("site-theme")).toBe("bands");
  });

  it("the header and the footer lead to the theme's own pages (#426)", () => {
    html.dataset.theme = "gazette";
    render(<SiteFrame current="docs">x</SiteFrame>);
    expect(within(screen.getByRole("banner")).getByRole("link", { name: "riso-tape" })).toHaveAttribute("href", "/gazette/");
    expect(within(screen.getByRole("contentinfo")).getByRole("link", { name: "3D showcase" })).toHaveAttribute("href", "/showcase/gazette/");
  });

  it("still works in a browser that stores nothing", () => {
    const refuse = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("no storage");
    });
    render(<SiteFrame current="docs">x</SiteFrame>);
    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(html.dataset.theme).toBe("dark");
    refuse.mockRestore();
  });
});

describe("GettingStarted", () => {
  it("shows the theme attribute for Bands and Gazette", () => {
    for (const theme of ["bands", "gazette"] as const) {
      const { unmount } = render(<GettingStarted theme={theme} />);
      expect(screen.getByText(`<html lang="en" data-theme="${theme}">`)).toBeInTheDocument();
      unmount();
    }
  });

  it.each(THEMES)("heading does not promise a step count the list lacks (%s)", (theme) => {
    render(<GettingStarted theme={theme} />);
    const heading = screen.getByRole("heading", { level: 2 });
    const count = screen.getAllByRole("listitem").length;
    expect(count).toBe(theme === "overprint" ? 3 : 4);
    expect(heading.textContent).not.toMatch(/\b(three|four|\d+)\b/i);
  });

  it("shows no theme attribute for Overprint", () => {
    const { container } = render(<GettingStarted theme="overprint" />);
    expect(container.textContent).not.toContain("data-theme");
  });

  it("has an install, a CSS and a component step, each with a caption and a copy button", () => {
    render(<GettingStarted theme="overprint" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    for (const name of ["Terminal", "app.css", "save.tsx"]) expect(screen.getByRole("region", { name })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /copy/i })).toHaveLength(3);
    const css = screen.getByRole("region", { name: "app.css" }).textContent ?? "";
    const order = ["fonts/bricolage-grotesque.css", "css/tokens.css", "css/page.css", "css/grounds.css", "react/styles.css"].map((s) => css.indexOf(s));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it.each(THEMES)("has no axe violations (%s)", async (theme) => {
    const { container } = render(<GettingStarted theme={theme} />);
    await expectNoA11yViolations(container);
  });
});
