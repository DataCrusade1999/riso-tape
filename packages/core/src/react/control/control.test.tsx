// Checkbox, RadioGroup and Switch (plan 3.5, board B23): Radix attributes, labels and errors,
// keyboard, the async switch, axe and SSR.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Checkbox } from "./checkbox";
import { RadioGroup } from "./radio-group";
import { Switch } from "./switch";

const describedTexts = (el: HTMLElement) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? `missing #${id}`);

const OPTIONS = [
  { value: "hour", label: "Last hour" },
  { value: "day", label: "Today", helper: "Since midnight." },
  { value: "custom", label: "Custom range", disabled: true },
];

describe("Checkbox", () => {
  test("the label clicks it; Radix role, aria-checked and data-state stay", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Send me the digest" name="digest" />);
    const box = screen.getByRole("checkbox", { name: "Send me the digest" });
    expect(box.getAttribute("aria-checked")).toBe("false");
    expect(box.getAttribute("data-state")).toBe("unchecked");
    await user.click(screen.getByText("Send me the digest"));
    expect(box.getAttribute("aria-checked")).toBe("true");
    expect(box.getAttribute("data-state")).toBe("checked");
  });

  test("indeterminate is mixed and draws the bar", () => {
    render(<Checkbox label="All tracks" checked="indeterminate" />);
    const box = screen.getByRole("checkbox", { name: "All tracks" });
    expect(box.getAttribute("aria-checked")).toBe("mixed");
    expect(box.querySelector(".rt-control__mark")?.getAttribute("data-state")).toBe("indeterminate");
  });

  test("helper and error are linked; error sets aria-invalid; required stays", () => {
    render(<Checkbox label="I agree" helper="You can change it later." error="Tick this to go on." required />);
    const box = screen.getByRole("checkbox", { name: "I agree" });
    expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(box.getAttribute("aria-required")).toBe("true");
    expect(describedTexts(box)).toEqual(["You can change it later.", "Tick this to go on."]);
  });

  test("disabled does not toggle", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Locked" disabled />);
    await user.click(screen.getByText("Locked"));
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("false");
  });
});

describe("RadioGroup", () => {
  test("the legend names the group; a label picks its option; disabled stays out", async () => {
    // Arrow keys (Radix roving focus) are checked in a real browser: playwright/controls.spec.ts.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<RadioGroup legend="Range" options={OPTIONS} defaultValue="hour" onValueChange={onValueChange} />);
    expect(screen.getByRole("radiogroup", { name: "Range" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Last hour" }).getAttribute("aria-checked")).toBe("true");
    await user.click(screen.getByText("Today"));
    expect(onValueChange).toHaveBeenLastCalledWith("day");
    expect(screen.getByRole("radio", { name: "Today" }).getAttribute("data-state")).toBe("checked");
    await user.click(screen.getByText("Custom range"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  test("option helpers link to their option; required and error reach the group", () => {
    render(<RadioGroup legend="Range" options={OPTIONS} required error="Pick a range." />);
    expect(describedTexts(screen.getByRole("radio", { name: "Today" }))).toEqual(["Since midnight."]);
    const group = screen.getByRole("radiogroup", { name: /^Range ?\(required\)$/ });
    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(group.getAttribute("aria-required")).toBe("true");
    expect(describedTexts(group)).toEqual(["Pick a range."]);
  });
});

describe("Switch", () => {
  test("role switch with the word beside it, aria-hidden; the label toggles it", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch label="Autoplay next loop" helper="Starts the next loop." onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole("switch", { name: "Autoplay next loop" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(describedTexts(sw)).toEqual(["Starts the next loop."]);
    const word = document.querySelector(".rt-switch__word");
    expect(word?.textContent).toBe("Off");
    expect(word?.getAttribute("aria-hidden")).toBe("true");
    await user.click(screen.getByText("Autoplay next loop"));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(sw.getAttribute("aria-checked")).toBe("true");
    expect(word?.textContent).toBe("On");
  });

  test("async: busy while pending, flips only on success", async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    render(<Switch label="Cache" onCheckedChange={() => new Promise<void>((r) => (resolve = r))} />);
    const sw = screen.getByRole("switch", { name: "Cache" });
    await user.click(sw);
    expect(sw.getAttribute("aria-busy")).toBe("true");
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(document.querySelector(".rt-switch__busy")).not.toBeNull();
    await user.click(sw);
    await act(async () => resolve());
    expect(sw.hasAttribute("aria-busy")).toBe(false);
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });

  test("async: a rejection leaves it unchanged and calls onError", async () => {
    const user = userEvent.setup();
    const onError = vi.fn();
    const err = new Error("offline");
    render(<Switch label="Cache" onCheckedChange={() => Promise.reject(err)} onError={onError} />);
    const sw = screen.getByRole("switch", { name: "Cache" });
    await user.click(sw);
    await act(async () => {});
    expect(onError).toHaveBeenCalledWith(err);
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(sw.hasAttribute("aria-busy")).toBe(false);
  });

  test("controlled: follows checked, not its own clicks", async () => {
    const user = userEvent.setup();
    render(<Switch label="Live" checked={false} onCheckedChange={() => {}} />);
    const sw = screen.getByRole("switch", { name: "Live" });
    await user.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("false");
  });

  test("looks: word inside the track for A, a glyph in the knob for B, custom words", () => {
    render(
      <>
        <Switch label="A" look="word" defaultChecked onText="Yes" offText="No" />
        <Switch label="B" look="glyph" />
      </>,
    );
    const a = screen.getByRole("switch", { name: "A" });
    expect(a.querySelector(".rt-switch__inner-word")?.textContent).toBe("Yes");
    expect(a.querySelector(".rt-switch__inner-word")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByRole("switch", { name: "B" }).querySelector(".rt-switch__glyph")).not.toBeNull();
    expect(document.querySelectorAll(".rt-switch__word")).toHaveLength(0);
  });
});

describe("form controls", () => {
  test("no axe violations in every state", async () => {
    const { container } = render(
      <div>
        <Checkbox label="One" />
        <Checkbox label="Two" defaultChecked helper="Help." />
        <Checkbox label="Three" checked="indeterminate" />
        <Checkbox label="Four" disabled error="Fix it." />
        <RadioGroup legend="Range" options={OPTIONS} defaultValue="day" helper="Pick one." />
        <Switch label="Square" defaultChecked />
        <Switch label="Word" look="word" />
        <Switch label="Glyph" look="glyph" disabled defaultChecked />
      </div>,
    );
    await expectNoA11yViolations(container);
  });

  test("renders on the server and hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <div>
        <Checkbox label="One" helper="Help." error="Fix it." />
        <RadioGroup legend="Range" options={OPTIONS} defaultValue="hour" required />
        <Switch label="Square" helper="Help." defaultChecked />
        <Switch label="Glyph" look="glyph" />
      </div>,
    );
    unmount();
  });
});
