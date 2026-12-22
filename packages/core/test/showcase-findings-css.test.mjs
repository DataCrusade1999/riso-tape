// Issues #322 and #324: rules jsdom can't show, found on the built showcase site.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const read = (path) => readFileSync(new URL(`../src/react/${path}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

test("Counter keeps the spaces of a formatted value: each character is a flex item", () => {
  const css = read("counter/counter.css");
  expect(css).toMatch(/\.rt-counter__digits > :not\(\.rt-counter__digit\) \{\s*white-space:\s*pre;/);
  // The digit strip stacks 0 to 9 by wrapping, so pre must not reach it.
  expect(css.match(/white-space/g)).toHaveLength(1);
});

test("the header's and the Footer's text take the ink of the ground it sits on", () => {
  const css = read("nav/nav.css");
  expect(css).toMatch(/\.rt-site-header,\s*\.rt-footer \{[^}]*color:\s*var\(--rt-ground-text, var\(--rt-color-text-primary\)\);/);
  expect(css).toMatch(/\.rt-site-header__wordmark \{[^}]*color:\s*var\(--rt-ground-text, var\(--rt-color-text-primary\)\);/);
  expect(css).toMatch(/\.rt-footer__note \{[^}]*color:\s*var\(--rt-ground-text, var\(--rt-color-text-secondary\)\);/);
});

test("LiveChart shows a phone its newest 24 bars before JavaScript picks the count", () => {
  expect(read("chart/chart.css")).toMatch(/@media \(max-width: 600px\) \{\s*\.rt-chart__slot:nth-last-child\(n \+ 25\) \{\s*display:\s*none;/);
});
