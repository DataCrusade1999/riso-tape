// Counter (plan 3.17, batch 7).
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Counter, CounterGroup } from "./counter";

const fmt = (n: number) => new Intl.NumberFormat("en-GB").format(n);

describe("Counter", () => {
  test("a dt and dd in a dl; the value is read as text, the rolling digits are hidden", async () => {
    const { container } = render(
      <CounterGroup>
        <Counter label="Runs today" value={1204} format={fmt} delta="+12 in the last minute" widthCh={6} />
      </CounterGroup>,
    );
    expect(container.querySelector("dl > div > dt")?.textContent).toBe("Runs today");
    const dd = container.querySelector("dd") as HTMLElement;
    expect(dd.querySelector(".rt-visually-hidden")?.textContent).toBe("1,204");
    expect(dd.querySelector(".rt-counter__digits")?.getAttribute("aria-hidden")).toBe("true");
    expect(dd.querySelectorAll(".rt-counter__digit")).toHaveLength(4);
    expect(dd.style.getPropertyValue("--_w")).toBe("6ch");
    expect(screen.getByText("+12 in the last minute")).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  test("zero is a value; null is an en dash with the reason", () => {
    const { container, rerender } = render(
      <dl>
        <Counter label="Errors" value={0} format={fmt} />
      </dl>,
    );
    expect(container.querySelector(".rt-visually-hidden")?.textContent).toBe("0");
    rerender(
      <dl>
        <Counter label="Errors" value={null} reason="No reports" />
      </dl>,
    );
    expect(container.querySelector(".rt-counter__number")?.textContent).toBe("–");
    expect(screen.getByText("No reports")).toBeTruthy();
  });

  test("a digit keeps its column (keyed from the right) and its strip moves to the new digit", () => {
    const { container, rerender } = render(
      <dl>
        <Counter label="N" value={19} format={fmt} />
      </dl>,
    );
    const strips = () => Array.from(container.querySelectorAll<HTMLElement>(".rt-counter__strip"));
    const ones = () => strips().at(-1) as HTMLElement;
    expect(ones().style.getPropertyValue("--_d")).toBe("9");
    rerender(
      <dl>
        <Counter label="N" value={120} format={fmt} />
      </dl>,
    );
    expect(ones().style.getPropertyValue("--_d")).toBe("0");
    // The tens digit (2) is the same node that held the 1 before, so its strip rolls.
    expect((strips()[1] as HTMLElement).style.getPropertyValue("--_d")).toBe("2");
  });

  test("readout variant and size", () => {
    const { container } = render(
      <dl>
        <Counter label="Latency" value={42} variant="readout" size="xl" />
      </dl>,
    );
    const el = container.querySelector(".rt-counter") as HTMLElement;
    expect(el.dataset.variant).toBe("readout");
    expect(el.dataset.size).toBe("xl");
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <dl>
        <Counter label="N" value={5} format={fmt} />
      </dl>,
    );
    unmount();
  });
});
