// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BandsPage from "../app/(bands)/bands/page";
import { expectNoA11yViolations } from "../test/axe";
import { BandsLaunch } from "./bands-launch";

const submit = (email: string) => {
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: email } });
  fireEvent.submit(screen.getByRole("form", { name: "Start a mix" }));
};

describe("BandsLaunch", () => {
  it("has one call to action, with its sticker", () => {
    const { container } = render(<BandsLaunch />);
    expect(container.querySelectorAll(".rt-cta")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Start a mix/ })).toHaveTextContent("Free");
  });

  it("asks for an email in words, and says who gets it", () => {
    render(<BandsLaunch />);
    submit("not an email");
    expect(screen.getByLabelText(/^Email/)).toBeInvalid();
    expect(screen.getByText("Enter an email address, such as you@example.com.")).toBeInTheDocument();
    submit("you@example.com");
    expect(screen.getByLabelText(/^Email/)).toBeValid();
    expect(screen.getByRole("status", { name: "Sign-up" })).toHaveTextContent("Nothing was sent: Mixtape is made up.");
  });

  it.each(["", "a@@example.com", "a@example..com"])("refuses %j", (email) => {
    render(<BandsLaunch />);
    submit(email);
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("status", { name: "Sign-up", hidden: true })).toBeEmptyDOMElement();
  });

  it("gives each status a word and a shape", () => {
    const { container } = render(<BandsLaunch />);
    const badges = [...container.querySelectorAll(".rt-status")];
    expect(badges.map((b) => b.textContent)).toEqual(["Live now", "Live", "Paused"]);
    for (const badge of badges) expect(badge.querySelector("svg")).not.toBeNull();
  });

  it("has no axe violations", async () => {
    const { container } = render(<BandsLaunch />);
    await expectNoA11yViolations(container, { "heading-order": { enabled: false } });
  });
});

describe("the Bands page", () => {
  it("shows its own screen's source", () => {
    render(<BandsPage />);
    fireEvent.click(screen.getByRole("button", { name: "See the code" }));
    expect(within(screen.getByRole("region", { name: "bands-launch.tsx" })).getByText(/export function BandsLaunch/)).toBeVisible();
  });
});
