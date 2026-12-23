// ToolCard and Tracklist (plan 3.9, 3.10; batch 11).
import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Tracklist, TracklistRow } from "../tracklist/tracklist";
import { ToolCard } from "./tool-card";

describe("ToolCard", () => {
  test("one link named by the title then the tag", async () => {
    const { container } = render(<ToolCard title="DNS lookup" description="Records for a domain." href="/tools/dns" status="live" tool="dns" />);
    const link = screen.getByRole("link");
    expect(link.textContent?.startsWith("DNS lookup")).toBe(true);
    expect(link.textContent).toContain("Live");
    expect(link.getAttribute("data-tool")).toBe("dns");
    expect(container.querySelectorAll("a")).toHaveLength(1);
    await expectNoA11yViolations(container);
  });

  test("locked still links, with a Sign in tag; error shows Down", () => {
    const { rerender } = render(<ToolCard title="Ports" description="d" href="/sign-in" status="locked" />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/sign-in");
    expect(screen.getByRole("link").textContent).toContain("Sign in");
    rerender(<ToolCard title="Ports" description="d" href="/tools/ports" status="error" />);
    expect(screen.getByRole("link").textContent).toContain("Down");
  });

  test("loading is a hidden placeholder, not a link", () => {
    const { container } = render(<ToolCard title="T" description="d" href="/" loading />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  });

  test("linkComponent renders the card", () => {
    const Custom = (props: ComponentProps<"a">) => <a data-custom="" {...props} />;
    const { container } = render(<ToolCard title="T" description="d" href="/" linkComponent={Custom} />);
    expect(container.querySelector("a[data-custom]")).not.toBeNull();
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<ToolCard title="T" description="d" href="/" status="paused" />);
    unmount();
  });
});

describe("Tracklist", () => {
  test("a list of rows with one link each; the tag is in the link text", async () => {
    const { container } = render(
      <Tracklist>
        <TracklistRow name="Loops" description="Background music" href="/loops" status="live" />
        <TracklistRow name="Ports" description="Open ports" href="/sign-in" status="locked" />
      </Tracklist>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getAllByRole("link")[1]?.textContent).toContain("Sign in");
    await expectNoA11yViolations(container);
  });

  test("the index shows only in an ordered list (CSS keyed on data-ordered)", () => {
    const { container } = render(
      <Tracklist ordered>
        <TracklistRow name="Loops" description="d" href="/" index={1} />
      </Tracklist>,
    );
    expect(container.querySelector("ul")).toBeNull();
    expect(container.querySelector("ol")?.hasAttribute("data-ordered")).toBe(true);
    expect(container.querySelector(".rt-tracklist__index")?.textContent).toBe("01");
  });

  test("rowHover picks the bar under the pointer: the ink bar by default, the tint on request", () => {
    const { container, rerender } = render(<Tracklist />);
    const list = () => container.querySelector(".rt-tracklist");
    expect(list()?.hasAttribute("data-row-hover")).toBe(false);
    rerender(<Tracklist rowHover="tint" />);
    expect(list()?.getAttribute("data-row-hover")).toBe("tint");
    rerender(<Tracklist ordered rowHover="tint" />);
    expect(list()?.getAttribute("data-row-hover")).toBe("tint");
    expect(list()?.hasAttribute("rowhover")).toBe(false);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <Tracklist>
        <TracklistRow name="A" description="d" href="/" fullWidth />
      </Tracklist>,
    );
    unmount();
  });
});
