// CallToAction (DESIGN.md 13.4, boards B18 and B19).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { CallToAction } from "./call-to-action";

describe("CallToAction", () => {
  test("a button with the lift look by default, and its sticker hidden from assistive tech", async () => {
    const onClick = vi.fn();
    const { container } = render(
      <CallToAction sticker="New" onClick={onClick}>
        Start free
      </CallToAction>,
    );
    const button = screen.getByRole("button", { name: "Start free" });
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-look")).toBe("lift");
    expect(button.hasAttribute("data-state")).toBe(false);
    expect(container.querySelector(".rt-cta__sticker")!.getAttribute("aria-hidden")).toBe("true");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    await expectNoA11yViolations(container);
  });

  test("look, tone and the arrow tip", () => {
    const { container } = render(
      <CallToAction look="split" tone="magenta">
        Get started
      </CallToAction>,
    );
    const button = container.querySelector(".rt-cta")!;
    expect(button.getAttribute("data-look")).toBe("split");
    expect(button.getAttribute("data-tone")).toBe("magenta");
    expect(container.querySelector(".rt-cta__tip svg")).not.toBeNull();
  });

  test("loading with progress: busy, clicks swallowed, the bar fills and the percentage shows", async () => {
    const onClick = vi.fn();
    const { container } = render(
      <CallToAction state="loading" progress={61.6} loadingLabel="Saving" onClick={onClick}>
        Save
      </CallToAction>,
    );
    const button = container.querySelector("button")!;
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.textContent).toContain("Saving");
    expect(container.querySelector(".rt-cta__pct")!.textContent).toBe("62%");
    const bar = container.querySelector<HTMLElement>(".rt-cta__bar")!;
    expect(bar.hasAttribute("data-known")).toBe(true);
    expect(bar.style.getPropertyValue("--_pct")).toBe("62%");
    expect(bar.querySelector(".rt-band-strip")!.hasAttribute("data-run")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("Saving");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test("loading without progress runs the bands and shows no percentage", () => {
    const { container } = render(<CallToAction state="loading">Save</CallToAction>);
    expect(container.querySelector(".rt-cta__pct")).toBeNull();
    expect(container.querySelector(".rt-cta__bar")!.hasAttribute("data-known")).toBe(false);
    expect(container.querySelector(".rt-cta__bar .rt-band-strip")!.hasAttribute("data-run")).toBe(true);
    expect(screen.getByRole("status").textContent).toBe("Working");
  });

  test("done shows a tick and doneLabel; failed a triangle and failedLabel", () => {
    const { container, rerender } = render(
      <CallToAction state="done" doneLabel="You're in">
        Join
      </CallToAction>,
    );
    expect(container.querySelector("button")!.textContent).toBe("You're in");
    expect(container.querySelector(".rt-cta__glyph path")!.getAttribute("d")).toMatch(/^M3 10.5/);
    expect(screen.getByRole("status").textContent).toBe("You're in");
    rerender(<CallToAction state="failed">Join</CallToAction>);
    expect(container.querySelector("button")!.getAttribute("data-state")).toBe("failed");
    expect(container.querySelector("button")!.textContent).toBe("Failed, try again");
    expect(container.querySelector(".rt-cta__glyph path")!.getAttribute("d")).toMatch(/^M10 2/);
  });

  test("aria-disabled or loading: the click reaches neither onClick nor a parent", async () => {
    const onClick = vi.fn();
    const parent = vi.fn();
    const { rerender } = render(
      <div onClick={parent}>
        <CallToAction aria-disabled onClick={onClick}>
          Go
        </CallToAction>
      </div>,
    );
    await userEvent.click(screen.getByRole("button"));
    rerender(
      <div onClick={parent}>
        <CallToAction state="loading" onClick={onClick}>
          Go
        </CallToAction>
      </div>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
    expect(parent).not.toHaveBeenCalled();
  });

  test("a disabled asChild link: its own handlers, middle-click and Enter do nothing", async () => {
    const own = vi.fn();
    const parent = vi.fn();
    render(
      <div onClick={parent} onAuxClick={parent}>
        <CallToAction asChild aria-disabled>
          <a href="#go" onClick={own}>
            Go
          </a>
        </CallToAction>
      </div>,
    );
    const link = screen.getByRole("link");
    await userEvent.click(link);
    await userEvent.pointer({ keys: "[MouseMiddle]", target: link });
    link.focus();
    await userEvent.keyboard("{Enter}");
    expect(own).not.toHaveBeenCalled();
    expect(parent).not.toHaveBeenCalled();
  });

  test("disabled maps to aria-disabled and blocks an asChild link too", async () => {
    const own = vi.fn();
    render(
      <CallToAction asChild disabled>
        <a href="#go" onClick={own}>
          Go
        </a>
      </CallToAction>,
    );
    const link = screen.getByRole("link");
    expect(link.getAttribute("aria-disabled")).toBe("true");
    expect(link.hasAttribute("disabled")).toBe(false);
    await userEvent.click(link);
    expect(own).not.toHaveBeenCalled();
  });

  test("asChild with the split look keeps the divided tip", () => {
    render(
      <CallToAction asChild look="split">
        <a href="#go">Go</a>
      </CallToAction>,
    );
    const link = screen.getByRole("link", { name: "Go" });
    expect(link.querySelector(".rt-cta__tip > svg")).not.toBeNull();
    expect(link.hasAttribute("data-as-child")).toBe(true);
  });

  test("known progress is a progressbar outside the button; unknown has none", () => {
    const { rerender } = render(
      <CallToAction state="loading" progress={40} loadingLabel="Uploading">
        Go
      </CallToAction>,
    );
    const bar = screen.getByRole("progressbar", { name: "Uploading" });
    expect(bar.getAttribute("aria-valuenow")).toBe("40");
    expect(bar.closest("button")).toBeNull();
    rerender(<CallToAction state="loading">Go</CallToAction>);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  test("sheen and slide render their parts only when idle", () => {
    const { container, rerender } = render(<CallToAction look="sheen">Go</CallToAction>);
    expect(container.querySelector(".rt-cta__sheen")).not.toBeNull();
    rerender(<CallToAction look="slide">Go</CallToAction>);
    expect(container.querySelector(".rt-cta__slide .rt-band-strip")).not.toBeNull();
    rerender(<CallToAction look="slide" state="done">Go</CallToAction>);
    expect(container.querySelector(".rt-cta__slide")).toBeNull();
  });

  test("asChild renders the link with the look", () => {
    render(
      <CallToAction asChild sticker="Free">
        <a href="/signup">Sign up</a>
      </CallToAction>,
    );
    const link = screen.getByRole("link", { name: "Sign up" });
    expect(link.className).toBe("rt-cta");
    expect(link.getAttribute("data-look")).toBe("lift");
    expect(link.hasAttribute("type")).toBe(false);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <CallToAction state="loading" progress={40} sticker="New">
        Start
      </CallToAction>,
    );
    unmount();
  });
});
