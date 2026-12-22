// SourceLine and NoData (DESIGN.md 14.8, board G8).
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { NoData } from "./no-data";
import { SourceLine } from "./source-line";

test("SourceLine keeps a zero, and leaves out what is not given", () => {
  const { container } = render(<SourceLine source="The returning officer" updated="" version={0} />);
  expect(container.querySelector(".rt-source__text")!.textContent).toBe("Source: The returning officer. Data version 0.");
});

test("SourceLine says where the data came from; NoData says why there is none", async () => {
  const { container } = render(
    <SourceLine source="The returning officer" updated="3 May, 18:20" version="7">
      <a href="#method">Method</a>
    </SourceLine>,
  );
  expect(container.querySelector(".rt-source__text")).toHaveTextContent("Source: The returning officer. Updated 3 May, 18:20. Data version 7.");
  expect(screen.getByRole("link", { name: "Method" })).toBeInTheDocument();
  render(<NoData>Not published</NoData>);
  expect(screen.getByText("Not published")).toHaveClass("rt-no-data");
  await expectNoA11yViolations(container);
});
