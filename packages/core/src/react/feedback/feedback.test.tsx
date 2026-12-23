// Skeleton, SkeletonRegion, ProgressBar and Tooltip (plan 3.18, 3.19; batch 7).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { setMedia } from "../../../test/react/media";
import { expectCleanHydration } from "../../../test/react/ssr";
import { useFakeTimers } from "../../../test/react/timers";
import { ProgressBar } from "./progress-bar";
import { SkeletonRegion } from "./skeleton";
import { Skeleton } from "./skeleton-block";
import { Tooltip, TooltipProvider } from "./tooltip";

describe("SkeletonRegion", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("busy with a hidden Loading status, then 3s, 8s and 15s steps; content when done", async () => {
    const { advance } = useFakeTimers();
    const onTimeout = vi.fn();
    const { container, rerender } = render(
      <SkeletonRegion loading fallback={<Skeleton width={200} height={20} />} onTimeout={onTimeout}>
        <p>Loaded</p>
      </SkeletonRegion>,
    );
    const region = container.querySelector(".rt-skeleton-region__body") as HTMLElement;
    expect(screen.getByRole("status").closest("[aria-busy]")).toBeNull();
    expect(region.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Loading");
    expect(screen.queryByText("Loaded")).toBeNull();
    await advance(3000);
    expect(screen.getByRole("status").textContent).toBe("Still loading.");
    await advance(5000);
    expect(screen.getByRole("status").textContent).toBe("Still loading. Your connection looks slow.");
    expect(onTimeout).not.toHaveBeenCalled();
    await advance(7000);
    expect(onTimeout).toHaveBeenCalledOnce();
    rerender(
      <SkeletonRegion loading={false} fallback={<Skeleton />} onTimeout={onTimeout}>
        <p>Loaded</p>
      </SkeletonRegion>,
    );
    expect(region.hasAttribute("aria-busy")).toBe(false);
    expect(screen.getByText("Loaded")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  test("a handler supplied on a later render still runs at 15s, without restarting the clock", async () => {
    const { advance } = useFakeTimers();
    const onTimeout = vi.fn();
    const { rerender } = render(
      <SkeletonRegion loading fallback={<Skeleton />}>
        <p>x</p>
      </SkeletonRegion>,
    );
    await advance(10_000);
    rerender(
      <SkeletonRegion loading fallback={<Skeleton />} onTimeout={onTimeout}>
        <p>x</p>
      </SkeletonRegion>,
    );
    await advance(5000);
    expect(onTimeout).toHaveBeenCalledOnce();
  });

  test("skeleton blocks are hidden from assistive tech; large adds the border marker", async () => {
    const { container } = render(<Skeleton large width="100%" height={120} />);
    const block = container.firstElementChild as HTMLElement;
    expect(block.getAttribute("aria-hidden")).toBe("true");
    expect(block.hasAttribute("data-large")).toBe(true);
    expect(block.style.blockSize).toBe("120px");
    await expectNoA11yViolations(container);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <SkeletonRegion loading fallback={<Skeleton />}>
        <p>x</p>
      </SkeletonRegion>,
    );
    unmount();
  });
});

describe("ProgressBar", () => {
  test("determinate: progressbar with value and the percent text", async () => {
    const { container } = render(<ProgressBar label="Uploading" value={42.4} showPercent />);
    const bar = screen.getByRole("progressbar", { name: "Uploading" });
    expect(bar.getAttribute("aria-valuenow")).toBe("42");
    expect(container.textContent).toContain("42%");
    await expectNoA11yViolations(container);
  });

  test("indeterminate: no aria-valuenow", () => {
    const { container } = render(<ProgressBar label="Loading" value={null} />);
    expect(screen.getByRole("progressbar").hasAttribute("aria-valuenow")).toBe(false);
    expect(container.querySelector(".rt-progress")?.getAttribute("data-state")).toBe("indeterminate");
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<ProgressBar label="L" value={10} />);
    unmount();
  });
});

describe("Tooltip", () => {
  afterEach(() => setMedia("(pointer: coarse)", false));

  test("opens on focus, describes its trigger, Esc closes", async () => {
    render(
      <TooltipProvider>
        <Tooltip content="Updated 14:02">
          <button type="button">12s ago</button>
        </Tooltip>
      </TooltipProvider>,
    );
    await userEvent.tab();
    const tip = await screen.findByRole("tooltip");
    expect(tip.textContent).toBe("Updated 14:02");
    expect(screen.getByRole("button").getAttribute("aria-describedby")).toBe(tip.id);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  const inSection = (section: Record<string, string>) => (
    <TooltipProvider>
      <section {...section}>
        <Tooltip content="Updated 14:02">
          <button type="button">12s ago</button>
        </Tooltip>
      </section>
    </TooltipProvider>
  );
  const themeOf = (el: Element | null) => [el?.getAttribute("data-theme"), el?.getAttribute("data-scheme")];
  const tip = () => document.querySelector(".rt-tooltip");

  test("takes the theme of the section its trigger is in, and follows it", async () => {
    const { rerender } = render(inSection({ "data-theme": "gazette", "data-scheme": "dark", "data-rt-night": "carbon", "data-rt-page": "citron" }));
    await userEvent.tab();
    await screen.findByRole("tooltip");
    expect(themeOf(tip())).toEqual(["gazette", "dark"]);
    expect(tip()?.getAttribute("data-rt-night")).toBe("carbon");
    expect(tip()?.getAttribute("data-rt-page")).toBe("citron");
    rerender(inSection({ "data-theme": "bands" }));
    expect(themeOf(tip())).toEqual(["bands", null]);
    expect(tip()?.hasAttribute("data-rt-night")).toBe(false);
    expect(tip()?.hasAttribute("data-rt-page")).toBe(false);
    rerender(inSection({}));
    expect(themeOf(tip())).toEqual([null, null]);
  });

  test("leaves the page's own theme to the page", async () => {
    document.documentElement.setAttribute("data-theme", "dark");
    try {
      render(inSection({}));
      await userEvent.tab();
      await screen.findByRole("tooltip");
      expect(themeOf(tip())).toEqual([null, null]);
    } finally {
      document.documentElement.removeAttribute("data-theme");
    }
  });

  test("coarse pointer: the child alone", async () => {
    setMedia("(pointer: coarse)", true);
    render(
      <TooltipProvider>
        <Tooltip content="Updated 14:02">
          <button type="button">12s ago</button>
        </Tooltip>
      </TooltipProvider>,
    );
    await userEvent.tab();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
