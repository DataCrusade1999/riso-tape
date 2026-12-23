// SkipLink, SiteHeader, Footer and BottomBar (plan 3.21, batch 10).
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { BottomBar } from "./bottom-bar";
import { Footer } from "./footer";
import type { NavItem } from "./nav-item";
import { SegmentedNav } from "./segmented-nav";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";

const ITEMS: [NavItem, NavItem, NavItem] = [
  { label: "Home", href: "/", current: true },
  { label: "Tools", href: "/tools" },
  { label: "Writing", href: "/writing" },
];

describe("SkipLink", () => {
  test("links to the target with a default label", async () => {
    const { container } = render(
      <>
        <SkipLink targetId="main" />
        <main id="main">Body</main>
      </>,
    );
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(link.getAttribute("href")).toBe("#main");
    await expectNoA11yViolations(container);
  });
});

describe("SiteHeader", () => {
  test("a banner with one Primary nav, the current page marked, and the search node", async () => {
    const { container } = render(<SiteHeader wordmark="Your Name" wordmarkHref="/" items={ITEMS} search={<button type="button">Search</button>} />);
    expect(screen.getByRole("banner")).toBeTruthy();
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav.querySelectorAll("a")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Tools" }).hasAttribute("aria-current")).toBe(false);
    expect(screen.getByRole("button", { name: "Search" })).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  test("linkComponent renders every link", () => {
    const Custom = (props: ComponentProps<"a">) => <a data-custom="" {...props} />;
    const { container } = render(<SiteHeader wordmark="W" wordmarkHref="/" items={ITEMS} linkComponent={Custom} />);
    expect(container.querySelectorAll("a[data-custom]")).toHaveLength(4);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<SiteHeader wordmark="W" wordmarkHref="/" items={ITEMS} />);
    unmount();
  });
});

describe("Footer", () => {
  test("contentinfo with links; external ones get rel and the glyph", async () => {
    const { container } = render(
      <Footer
        wordmark="Your Name"
        links={[
          { label: "Source", href: "https://example.com", external: true },
          { label: "Writing", href: "/writing" },
        ]}
        note="MIT licence"
      />,
    );
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    const ext = screen.getByRole("link", { name: "Source" });
    expect(ext.getAttribute("rel")).toBe("noopener noreferrer");
    expect(ext.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Writing" }).hasAttribute("rel")).toBe(false);
    expect(screen.getByText("MIT licence")).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<Footer wordmark="W" links={[{ label: "A", href: "/a" }]} />);
    unmount();
  });
});

describe("BottomBar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("a Primary nav of slots, current marked, search slot calls onOpen", async () => {
    const onOpen = vi.fn();
    const { container } = render(<BottomBar items={ITEMS} search={{ onOpen }} />);
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe("page");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onOpen).toHaveBeenCalledOnce();
    await expectNoA11yViolations(container);
  });

  test("marks body while mounted", () => {
    const { unmount } = render(<BottomBar items={[ITEMS[0]]} />);
    expect(document.body.getAttribute("data-bottom-bar")).toBe("true");
    unmount();
    expect(document.body.hasAttribute("data-bottom-bar")).toBe(false);
  });

  test("hides while the visual viewport shrinks by more than 150px (the keyboard)", () => {
    const listeners: (() => void)[] = [];
    const vv = { height: window.innerHeight, addEventListener: (_: string, f: () => void) => listeners.push(f), removeEventListener: () => {} };
    vi.stubGlobal("visualViewport", vv);
    render(<BottomBar items={[ITEMS[0]]} />);
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav.hasAttribute("hidden")).toBe(false);
    act(() => {
      vv.height = window.innerHeight - 300;
      for (const f of listeners) f();
    });
    expect(nav.hasAttribute("hidden")).toBe(true);
    act(() => {
      vv.height = window.innerHeight - 100;
      for (const f of listeners) f();
    });
    expect(nav.hasAttribute("hidden")).toBe(false);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<BottomBar items={[ITEMS[0], ITEMS[1]]} />);
    unmount();
  });
});

describe("SiteHeader, a second group and links on phones (#312)", () => {
  const themes = <SegmentedNav label="Theme" items={[{ label: "Paper", href: "/", current: true }, { label: "Night", href: "/night" }]} />;

  test("the second group sits between the wordmark and the links, and each navigation has its own name", async () => {
    const { container } = render(<SiteHeader wordmark="W" wordmarkHref="/" items={ITEMS} secondaryNav={themes} />);
    expect(screen.getAllByRole("navigation").map((n) => n.getAttribute("aria-label") ?? document.getElementById(n.getAttribute("aria-labelledby")!)?.textContent)).toEqual(["Theme", "Primary"]);
    await expectNoA11yViolations(container);
  });

  test("links stay on phones only when asked", () => {
    const { container, rerender } = render(<SiteHeader wordmark="W" wordmarkHref="/" items={ITEMS} />);
    const header = container.querySelector(".rt-site-header")!;
    expect(header.hasAttribute("data-phone-links")).toBe(false);
    expect(container.querySelector(".rt-site-header__secondary")).toBeNull();
    rerender(<SiteHeader wordmark="W" wordmarkHref="/" items={ITEMS} phoneLinks="stacked" />);
    expect(header.getAttribute("data-phone-links")).toBe("stacked");
  });

  test("inline keeps the short links, marks the rest, and takes a button beside the second group (#387)", async () => {
    const header = (
      <SiteHeader
        wordmark="W"
        wordmarkHref="/"
        items={[{ label: "Docs", href: "/docs" }, { label: "Source", href: "https://example.com", external: true, hideOnPhone: true }]}
        phoneLinks="inline"
        search={<button type="button">Search</button>}
        secondaryNav={
          <>
            {themes}
            <button type="button" aria-pressed="false">
              Dark
            </button>
          </>
        }
      />
    );
    const { container, unmount } = render(header);
    expect(container.querySelector(".rt-site-header")!.getAttribute("data-phone-links")).toBe("inline");
    expect([...container.querySelectorAll("[data-hide-on-phone]")].map((li) => li.textContent)).toEqual(["Source"]);
    expect(container.querySelector(".rt-site-header__secondary")!.contains(screen.getByRole("button", { name: "Dark" }))).toBe(true);
    await expectNoA11yViolations(container);
    unmount();
    (await expectCleanHydration(header)).unmount();
  });

  test("a frame, links in the middle and staying on scroll are asked for (B34, #422)", async () => {
    const { container, rerender } = render(<SiteHeader wordmark="Your Name" wordmarkHref="/" items={ITEMS} />);
    const header = container.querySelector("header")!;
    const wordmark = screen.getByRole("link", { name: "Your Name" });
    for (const name of ["data-links", "data-sticky", "data-rt-ground"]) expect(header.hasAttribute(name), name).toBe(false);
    expect(wordmark.hasAttribute("data-frame")).toBe(false);
    const all = (frame: "line" | "shadow" | "label") => <SiteHeader wordmark="Your Name" wordmarkHref="/" wordmarkFrame={frame} linksAlign="center" sticky ground="aurora" items={ITEMS} />;
    rerender(all("shadow"));
    expect(header.dataset).toMatchObject({ links: "center", sticky: "", rtGround: "aurora" });
    expect(wordmark.dataset.frame).toBe("shadow");
    expect(wordmark.children).toHaveLength(0);
    rerender(all("label"));
    expect(screen.getByRole("link", { name: "Your Name" }).querySelector("[aria-hidden='true'] .rt-band-strip")).toBeTruthy();
    await expectNoA11yViolations(container);
    (await expectCleanHydration(all("label"))).unmount();
  });

  test("an external item gets rel and the glyph, and skips linkComponent", () => {
    const Custom = (props: ComponentProps<"a">) => <a data-custom="" {...props} />;
    render(<SiteHeader wordmark="W" wordmarkHref="/" items={[{ label: "Source", href: "https://example.com", external: true }]} linkComponent={Custom} />);
    const link = screen.getByRole("link", { name: "Source" });
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector(".rt-link__external")).toBeTruthy();
    expect(link.hasAttribute("data-custom")).toBe(false);
  });
});

describe("SegmentedNav (#270)", () => {
  const items: NavItem[] = [{ label: "Day", href: "/day" }, { label: "Week", href: "/week", current: true }, { label: "Month", href: "/month" }];

  test("a named navigation of links, the current one marked with a tick", async () => {
    const { container } = render(<SegmentedNav label="Range" items={items} />);
    const nav = screen.getByRole("navigation", { name: "Range" });
    expect([...nav.querySelectorAll("a")].map((a) => a.getAttribute("aria-current"))).toEqual([null, "page", null]);
    expect(nav.querySelectorAll("svg")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Week" }).querySelector("svg")).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  test("a hidden label still names it; linkComponent renders the links", () => {
    const Custom = (props: ComponentProps<"a">) => <a data-custom="" {...props} />;
    const { container } = render(<SegmentedNav label="Range" labelHidden items={items} linkComponent={Custom} />);
    expect(screen.getByRole("navigation", { name: "Range" })).toBeTruthy();
    expect(screen.queryByText("Range")).toBeNull();
    expect(container.querySelectorAll("a[data-custom]")).toHaveLength(3);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<SegmentedNav label="Range" items={items} />);
    unmount();
  });
});
