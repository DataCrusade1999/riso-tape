// Shared by the theme sweeps (gazette.spec.ts, dark.spec.ts): the built stories, and what they paint.
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";

const index = JSON.parse(readFileSync(new URL("../storybook-static/index.json", import.meta.url), "utf8")) as {
  entries: Record<string, { id: string; type: string }>;
};

/** Every story's id but those that match one of `skip`. */
export const storiesExcept = (skip: RegExp[]) =>
  Object.values(index.entries)
    .filter((e) => e.type === "story" && !skip.some((re) => re.test(e.id)))
    .map((e) => e.id);

/** "#0078bf" as "0, 120, 191", the way computed styles print it. */
export const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(", ");

/**
 * Every colour a riso-tape part paints (its own element, its SVG children and its ::before and
 * ::after), checked against the inks a theme bans ("r, g, b" to a name). With `pink`, that ink is
 * allowed only as the live dot (and its ring), the current-page underline and the bottom bar's
 * current marker, and the second ink of a Title, a hidden copy (DESIGN.md 14.1).
 */
export async function paintedInks(page: Page, banned: Record<string, string>, pink = "") {
  return page.evaluate(
    ({ banned, pink }) => {
      const found = new Set<string>();
      const parse = (value: string) => {
        const out: string[] = [];
        for (const m of value.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)) out.push(`${m[1]}, ${m[2]}, ${m[3]}`);
        for (const m of value.matchAll(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/g))
          out.push([m[1], m[2], m[3]].map((c) => Math.round(Number(c) * 255)).join(", "));
        return out;
      };
      const name = (el: Element) => {
        const cls = [...el.classList].find((c) => c.startsWith("rt-"));
        return cls ? `.${cls}` : `${el.tagName.toLowerCase()} in .${[...(el.closest('[class*="rt-"]')?.classList ?? [])].find((c) => c.startsWith("rt-"))}`;
      };
      const pinkAllowed = (el: Element, prop: string, pseudo: string) =>
        (prop === "color" && el.matches(".rt-title__ghost")) ||
        (prop === "fill" && el.closest(".rt-glyph-dot") !== null) ||
        (el.matches(".rt-beat-dot") && (prop === "background-color" || prop === "box-shadow")) ||
        (prop === "text-decoration-color" && el.closest('[aria-current="page"]') !== null) ||
        (pseudo === "::before" && prop === "background-color" && el.matches('[aria-current="page"]'));

      const check = (el: Element, pseudo: string) => {
        const cs = getComputedStyle(el, pseudo || null);
        if (pseudo && (cs.content === "none" || cs.content === "normal")) return;
        const props = ["color", "background-color", "background-image", "box-shadow", "fill", "stroke"];
        for (const side of ["top", "right", "bottom", "left"])
          if (cs.getPropertyValue(`border-${side}-style`) !== "none" && Number.parseFloat(cs.getPropertyValue(`border-${side}-width`)) > 0)
            props.push(`border-${side}-color`);
        if (cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0) props.push("outline-color");
        if (cs.textDecorationLine !== "none") props.push("text-decoration-color");
        for (const prop of props) {
          // Unpainted values: a transparent fill, no image, no shadow.
          for (const c of parse(cs.getPropertyValue(prop))) {
            if (banned[c]) found.add(`${name(el)}${pseudo} ${prop}: ${banned[c]}`);
            if (c === pink && !pinkAllowed(el, prop, pseudo)) found.add(`${name(el)}${pseudo} ${prop}: pink`);
          }
        }
      };
      for (const el of document.querySelectorAll('[class*="rt-"], [class*="rt-"] svg *')) {
        const own = [...el.classList].some((c) => c.startsWith("rt-"));
        if (!own && !(el instanceof SVGElement)) continue;
        if (el.getClientRects().length === 0) continue;
        check(el, "");
        if (own) {
          check(el, "::before");
          check(el, "::after");
        }
      }
      return [...found].sort();
    },
    { banned, pink },
  );
}
