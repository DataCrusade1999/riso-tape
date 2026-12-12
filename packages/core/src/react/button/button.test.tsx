// Button (plan 3.2, batch 2): variants, states, the aria-disabled and loading contracts,
// axe and SSR. Lift, shadow, width hold and targets are checked by Playwright.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Button, type ButtonVariant } from "./button";

const VARIANTS: ButtonVariant[] = ["primary", "secondary", "deep", "ghost", "danger", "quiet-danger"];

describe("Button", () => {
  test("defaults: a secondary type=button with the label as its name", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-variant")).toBe("secondary");
    expect(button.className).toBe("rt-button");
  });

  test.each(VARIANTS)("variant %s is set as data-variant", (variant) => {
    render(<Button variant={variant}>Go</Button>);
    expect(screen.getByRole("button").getAttribute("data-variant")).toBe(variant);
  });

  test("ghost hovers: border is the default (no attribute), fill and underline opt in", () => {
    render(
      <>
        <Button variant="ghost">a</Button>
        <Button variant="ghost" ghostHover="fill">b</Button>
        <Button variant="ghost" ghostHover="underline">c</Button>
        <Button ghostHover="fill">d</Button>
      </>,
    );
    const [a, b, c, d] = screen.getAllByRole("button");
    expect(a?.hasAttribute("data-ghost-hover")).toBe(false);
    expect(b?.getAttribute("data-ghost-hover")).toBe("fill");
    expect(c?.getAttribute("data-ghost-hover")).toBe("underline");
    expect(d?.hasAttribute("data-ghost-hover")).toBe(false);
  });

  test("click, Enter and Space all activate it", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await user.click(screen.getByRole("button"));
    await user.keyboard("{Tab}");
    screen.getByRole("button").focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  test("aria-disabled stays focusable, swallows clicks and does not submit", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" aria-disabled="true" onClick={onClick}>
          Send
        </Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Send" });
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.click(button);
    await user.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(button.hasAttribute("disabled")).toBe(false);
  });

  test("the native disabled prop maps to aria-disabled, with the reason line", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled disabledReason="Fill in the address first" onClick={onClick}>
        Send
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Send" });
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText("Fill in the address first")).toBeTruthy();
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test("disabledReason renders a helper line linked by aria-describedby, only when disabled", () => {
    const { rerender } = render(
      <Button aria-disabled disabledReason="Fill in the address first" aria-describedby="other">
        Send
      </Button>,
    );
    const button = screen.getByRole("button");
    const ids = button.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(ids[0]).toBe("other");
    expect(document.getElementById(ids[1]!)?.textContent).toBe("Fill in the address first");
    rerender(<Button disabledReason="Fill in the address first">Send</Button>);
    expect(screen.getByRole("button").hasAttribute("aria-describedby")).toBe(false);
    expect(screen.queryByText("Fill in the address first")).toBeNull();
  });

  test("disabledReason: the button and reason share a column wrapper, and enabling keeps focus", () => {
    const { container, rerender } = render(
      <Button aria-disabled disabledReason="Fill in the address first">
        Send
      </Button>,
    );
    const stack = container.querySelector(".rt-button-stack")!;
    expect(stack.querySelector("button")).not.toBeNull();
    expect(stack.querySelector(".rt-button__reason")).not.toBeNull();
    const button = screen.getByRole("button");
    button.focus();
    rerender(<Button disabledReason="Fill in the address first">Send</Button>);
    expect(screen.getByRole("button")).toBe(button);
    expect(document.activeElement).toBe(button);
  });

  test("a reason passed only while disabled: the button is not remounted, focus stays", () => {
    const { container, rerender } = render(
      <Button aria-disabled disabledReason="Fill in the address first">
        Send
      </Button>,
    );
    const button = screen.getByRole("button");
    button.focus();
    rerender(<Button>Send</Button>);
    expect(screen.getByRole("button")).toBe(button);
    expect(document.activeElement).toBe(button);
    expect(container.querySelector(".rt-button-stack")!.hasAttribute("data-reason")).toBe(false);
  });

  test("loading: aria-busy, the label swaps, the status region fills, and clicks are ignored", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(
      <Button loadingLabel="Saving" onClick={onClick}>
        Save
      </Button>,
    );
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    rerender(
      <Button loading loadingLabel="Saving" onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("data-loader")).toBe("bar");
    expect(button.querySelector(".rt-button__bar")).not.toBeNull();
    // Both labels stay in the DOM (they size the button); only the active one is visible.
    const labels = Array.from(button.querySelectorAll(".rt-button__label"));
    expect(labels.map((l) => [l.textContent, l.getAttribute("data-active")])).toEqual([
      ["Save", "false"],
      ["Saving", "true"],
    ]);
    expect(status.textContent).toBe("Saving");
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test("loaders: steps and reels render their marks", () => {
    render(
      <>
        <Button loading loadingLabel="Saving" loader="steps">a</Button>
        <Button loading loadingLabel="Saving" loader="reels">b</Button>
      </>,
    );
    const [a, b] = screen.getAllByRole("button");
    expect(a?.querySelectorAll(".rt-button__steps > span")).toHaveLength(3);
    expect(b?.querySelector("svg.rt-button__reel")).not.toBeNull();
  });

  test("a chosen steps or reels loader is present but inactive when idle, so the width holds", () => {
    render(
      <>
        <Button loadingLabel="Saving" loader="steps">a</Button>
        <Button loadingLabel="Saving" loader="reels">b</Button>
      </>,
    );
    const [a, b] = screen.getAllByRole("button");
    expect(a?.querySelector(".rt-button__steps")?.getAttribute("data-active")).toBe("false");
    expect(b?.querySelector(".rt-button__reel")?.getAttribute("data-active")).toBe("false");
  });

  test("asChild keeps the icon, inside the child before its text", () => {
    render(
      <Button asChild icon={<svg data-testid="glyph" />}>
        <a href="/copy">Copy</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Copy" });
    expect(link.firstElementChild?.className).toBe("rt-button__icon");
    expect(link.querySelector('[data-testid="glyph"]')).not.toBeNull();
  });

  test("a disabled asChild child's own capture handlers do not run either", async () => {
    const user = userEvent.setup();
    const childCapture = vi.fn();
    const childKeyCapture = vi.fn();
    const { rerender } = render(
      <Button asChild aria-disabled>
        <a href="/next" onClickCapture={childCapture} onKeyDownCapture={childKeyCapture}>Continue</a>
      </Button>,
    );
    await user.click(screen.getByRole("link"));
    screen.getByRole("link").focus();
    await user.keyboard("{Enter}");
    expect(childCapture).not.toHaveBeenCalled();
    expect(childKeyCapture).not.toHaveBeenCalled();
    rerender(
      <Button asChild>
        <a href="#x" onClickCapture={childCapture}>Continue</a>
      </Button>,
    );
    await user.click(screen.getByRole("link"));
    expect(childCapture).toHaveBeenCalledTimes(1);
  });

  test("a disabled asChild link stops a middle-click (auxclick) from opening it", () => {
    const childAux = vi.fn();
    const { rerender } = render(
      <Button asChild aria-disabled>
        <a href="/next" onAuxClick={childAux}>Continue</a>
      </Button>,
    );
    const middle = () => {
      const event = new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 });
      screen.getByRole("link").dispatchEvent(event);
      return event;
    };
    expect(middle().defaultPrevented).toBe(true);
    expect(childAux).not.toHaveBeenCalled();
    rerender(
      <Button asChild>
        <a href="/next" onAuxClick={childAux}>Continue</a>
      </Button>,
    );
    expect(middle().defaultPrevented).toBe(false);
    expect(childAux).toHaveBeenCalledTimes(1);
  });

  test("a disabled asChild link stops Enter before the child's onKeyDown", async () => {
    const user = userEvent.setup();
    const childKey = vi.fn();
    render(
      <Button asChild aria-disabled>
        <a href="/next" onKeyDown={childKey}>Continue</a>
      </Button>,
    );
    screen.getByRole("link").focus();
    await user.keyboard("{Enter}");
    expect(childKey).not.toHaveBeenCalled();
  });

  test("loading without loadingLabel warns in development and announces Loading", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Button loading>Save</Button>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("loadingLabel"));
    expect(screen.getByRole("status").textContent).toBe("Loading");
    warn.mockRestore();
  });

  test("icon is decorative; fullWidthOnPhone sets its attribute", () => {
    render(
      <Button icon={<svg />} fullWidthOnPhone>
        Copy
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Copy" });
    expect(button.querySelector(".rt-button__icon")?.getAttribute("aria-hidden")).toBe("true");
    expect(button.hasAttribute("data-full-phone")).toBe(true);
  });

  test("asChild renders the link with the button's look and no status region", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const childClick = vi.fn();
    render(
      <Button asChild variant="primary" aria-disabled onClick={onClick}>
        <a href="/next" onClick={childClick}>Continue</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Continue" });
    expect(link.className).toBe("rt-button");
    expect(link.getAttribute("data-variant")).toBe("primary");
    expect(link.hasAttribute("type")).toBe(false);
    expect(screen.queryByRole("status")).toBeNull();
    await user.click(link);
    expect(onClick).not.toHaveBeenCalled();
    expect(childClick).not.toHaveBeenCalled();
  });

  test("every variant and state has no axe violations", async () => {
    const { container } = render(
      <div>
        {VARIANTS.map((v) => (
          <Button key={v} variant={v}>
            {v}
          </Button>
        ))}
        <Button aria-disabled disabledReason="Not yet">
          Disabled
        </Button>
        <Button loading loadingLabel="Saving">
          Save
        </Button>
      </div>,
    );
    await expectNoA11yViolations(container);
  });

  test("renders on the server and hydrates cleanly, idle and loading", async () => {
    const idle = await expectCleanHydration(<Button aria-disabled disabledReason="Not yet">Save</Button>);
    idle.unmount();
    const busy = await expectCleanHydration(
      <Button loading loadingLabel="Saving" loader="steps">
        Save
      </Button>,
    );
    busy.unmount();
  });
});
