// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import GazettePage from "../app/(gazette)/gazette/page";
import { expectNoA11yViolations } from "../test/axe";
import { GazetteResults } from "./gazette-results";
import { parties, SEATS } from "./made-up-results";

// Party names in the news, which this public page must never carry (#274).
const REAL = /\b(BJP|INC|Congress|AAP|TMC|DMK|AIADMK|SP|BSP|CPI|CPM|JDU|RJD|NCP|Shiv Sena|Bharatiya|Trinamool|Janata|Samajwadi|India|Democrats?|Republicans?|Labour|Conservatives?)\b/i;

describe("GazetteResults", () => {
  it("draws the declared seats against a majority, and names every party in the bar and in the table", () => {
    render(<GazetteResults />);
    const bar = screen.getByRole("group", { name: "Seats declared so far: 60 seats" });
    expect(bar).toBeVisible();
    const key = bar.closest("figure")!;
    for (const party of parties) expect(within(key).getAllByText(party.name).length).toBeGreaterThan(0);
    expect(key).toHaveTextContent("Majority, 31");
    expect(key).toHaveTextContent("Still counting");
    const table = screen.getByRole("table", { name: "Seats by party" });
    for (const party of parties) {
      const head = within(table).getByRole("rowheader", { name: party.name });
      expect(head.querySelector(".rt-swatch")).not.toBeNull();
    }
  });

  it("gives every party its own ink", () => {
    expect(new Set(parties.map((p) => p.slot)).size).toBe(parties.length);
  });

  it("adds up: seats, vote shares, changes and the declared count", () => {
    const sum = (pick: (p: (typeof parties)[number]) => number) => Math.round(parties.reduce((n, p) => n + pick(p), 0) * 10) / 10;
    expect(sum((p) => p.won + p.leading)).toBe(SEATS);
    expect(sum((p) => p.share)).toBe(100);
    expect(sum((p) => p.change)).toBe(0);
    render(<GazetteResults />);
    const seats = screen.getByText("Seats declared").parentElement!;
    expect(seats).toHaveTextContent(String(sum((p) => p.won)));
    expect(seats).toHaveTextContent(`${sum((p) => p.leading)} still counting`);
  });

  it("carries no real party or country", () => {
    const { container } = render(<GazettePage />);
    expect(container.querySelector(".site-screen")!.textContent).not.toMatch(REAL);
  });

  it("has no axe violations", async () => {
    const { container } = render(<GazetteResults />);
    await expectNoA11yViolations(container, { "heading-order": { enabled: false } });
  });
});

describe("the Gazette page", () => {
  it("shows its own screen's source", () => {
    render(<GazettePage />);
    fireEvent.click(screen.getByText("See the code"));
    expect(within(screen.getByRole("region", { name: "gazette-results.tsx" })).getByText(/export function GazetteResults/)).toBeVisible();
  });
});
