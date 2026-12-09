// Proves the harness: a sample component uses every helper, and each helper fails when it should.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useState, useSyncExternalStore } from "react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "./axe";
import { setMedia } from "./media";
import { expectCleanHydration } from "./ssr";
import { useFakeTimers } from "./timers";

const COARSE = "(pointer: coarse)";

function useCoarse(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(COARSE);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(COARSE).matches,
    () => false,
  );
}

function Sample({ label = "Save" }: { label?: string }) {
  const coarse = useCoarse();
  const [saving, setSaving] = useState(false);
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    if (!saving) return;
    const id = setInterval(() => setTicks((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [saving]);
  return (
    <div>
      <button type="button" aria-busy={saving} data-size={coarse ? "coarse" : "fine"} onClick={() => setSaving(true)}>
        {saving ? `Saving, ${ticks} s` : label}
      </button>
    </div>
  );
}

describe("react harness", () => {
  test("Testing Library, user-event and jest-dom work together", async () => {
    render(<Sample />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button")).toHaveTextContent("Saving, 0 s");
  });

  test("setMedia drives matchMedia and re-renders subscribers", async () => {
    render(<Sample />);
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "fine");
    setMedia(COARSE, true);
    expect(await screen.findByRole("button")).toHaveAttribute("data-size", "coarse");
  });

  test("the media store is reset between tests", () => {
    expect(window.matchMedia(COARSE).matches).toBe(false);
  });

  test("fake timers advance tick-driven state inside act", async () => {
    const timers = useFakeTimers();
    render(<Sample />);
    screen.getByRole("button").click();
    await timers.advance(3000);
    expect(screen.getByRole("button")).toHaveTextContent("Saving, 3 s");
  });

  test("the browser shims exist", () => {
    expect(new ResizeObserver(() => {})).toHaveProperty("observe");
    expect(new IntersectionObserver(() => {})).toHaveProperty("observe");
    const el = document.createElement("div");
    expect(() => el.scrollIntoView()).not.toThrow();
    expect(el.hasPointerCapture(1)).toBe(false);
    expect(new PointerEvent("pointerdown").type).toBe("pointerdown");
    expect(typeof requestAnimationFrame).toBe("function");
  });

  test("axe passes a labelled control", async () => {
    const { container } = render(<Sample />);
    await expectNoA11yViolations(container);
  });

  test("axe fails an input with no label", async () => {
    const { container } = render(<input type="text" />);
    await expect(expectNoA11yViolations(container)).rejects.toThrow(/label/);
  });

  test("hydration of the same props is clean", async () => {
    const { container, unmount } = await expectCleanHydration(<Sample />);
    expect(container.querySelector("button")).toHaveTextContent("Save");
    unmount();
  });

  test("a hydration mismatch fails", async () => {
    await expect(expectCleanHydration(<Sample label="Save" />, <Sample label="Send" />)).rejects.toThrow(/hydrat/i);
  });
});
