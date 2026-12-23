// A small wrapper around axe-core (the same as packages/core/test/react/axe.ts, copied: the
// site tests do not import across packages). jsdom has no layout or computed colour, so
// color-contrast is off; region is off because a component is tested outside a full page.
import axe from "axe-core";
import { expect } from "vitest";

type Rules = Record<string, { enabled: boolean }>;

export async function expectNoA11yViolations(container: Element, rules: Rules = {}): Promise<void> {
  const result = await axe.run(container, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false }, ...rules },
  });
  const report = result.violations
    .map((v) => `${v.id}: ${v.help}\n${v.nodes.map((n) => `  ${n.target.join(" ")}`).join("\n")}`)
    .join("\n");
  expect(result.violations, `axe found violations:\n${report}`).toEqual([]);
}
