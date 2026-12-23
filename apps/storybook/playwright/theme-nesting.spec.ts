// A theme on one section (DESIGN.md 13.5): a part looks the same under a theme however that section
// is nested in others. The six looks, three deep, compared with each look on its own.
import { expect, test } from "@playwright/test";
import { openStory } from "./helpers";

const LOOKS = [["light"], ["dark"], ["bands"], ["bands", "dark"], ["gazette"], ["gazette", "dark"]];

const PARTS = `
<button class="rt-button" data-variant="primary">x</button><button class="rt-button" data-variant="deep">x</button>
<button class="rt-button" data-variant="danger">x</button><button class="rt-button" data-variant="ghost">x</button>
<div class="rt-panel"><a class="rt-link" href="#x">x</a></div><p class="rt-error">x</p>
<span class="rt-status" data-status="live"><i class="rt-beat-dot"></i>x</span><span class="rt-status" data-status="down">x</span>
<span class="rt-chip">x</span><div class="rt-code"><div class="rt-code__strip"><span></span></div></div>
<button class="rt-cta" data-look="lift" data-tone="default"><span class="rt-cta__sticker">x</span></button>
<table class="rt-table"><thead><tr><th class="rt-table__th">x</th></tr></thead><tbody><tr aria-selected="true"><td class="rt-table__td">x</td></tr></tbody></table>
<div class="rt-toast"><div class="rt-toast__bar"></div></div><div class="rt-empty-state">x</div><div class="rt-offline-bar">x</div>
<svg class="rt-cassette"><rect class="rt-cassette__shell"/><rect class="rt-cassette__tape"/></svg>`;

test("a section's parts look the same three themes deep as they do alone", async ({ page }) => {
  await openStory(page, "components-button--playground", { width: 1440 });
  const { count, wrong } = await page.evaluate(
    ([looks, parts]) => {
      const PROPS = [
        "color", "background-color", "background-image", "border-top-color", "border-top-width", "border-top-style", "border-bottom-color",
        "border-left-width", "border-top-left-radius", "box-shadow", "fill", "stroke", "content", "display", "clip-path", "color-scheme",
      ];
      const at = ([theme, scheme]: string[]) => `data-theme="${theme}"${scheme ? ` data-scheme="${scheme}"` : ""}`;
      const read = (el: Element) =>
        [...el.querySelectorAll("*")].flatMap((e) => ["", "::before", "::after"].map((ps) => PROPS.map((p) => getComputedStyle(e, ps || null).getPropertyValue(p)).join("|")));
      let html = looks.map((l, i) => `<section ${at(l)} data-alone="${i}">${parts}</section>`).join("");
      for (const a of looks)
        for (const b of looks)
          looks.forEach((c, i) => {
            html += `<section ${at(a)}><section ${at(b)}><section ${at(c)} data-nested="${i}" data-path="${[a, b, c].map((l) => l.join("+")).join(" > ")}">${parts}</section></section></section>`;
          });
      const root = document.body.appendChild(document.createElement("div"));
      root.innerHTML = html;
      const alone = [...root.querySelectorAll("[data-alone]")].map(read);
      const nested = [...root.querySelectorAll<HTMLElement>("[data-nested]")];
      return {
        count: nested.length,
        wrong: nested.filter((s) => read(s).some((v, i) => v !== alone[Number(s.dataset.nested)][i])).map((s) => s.dataset.path),
      };
    },
    [LOOKS, PARTS] as const,
  );
  expect(count).toBe(216);
  expect(wrong).toEqual([]);
});

test("a theme on the part itself gives it the theme's shape too", async ({ page }) => {
  await openStory(page, "components-button--playground", { width: 1440 });
  const [own, inside] = await page.evaluate(() => {
    const root = document.body.appendChild(document.createElement("div"));
    root.innerHTML = '<div class="rt-panel" data-theme="bands">x</div><section data-theme="bands"><div class="rt-panel">x</div></section>';
    return [...root.querySelectorAll(".rt-panel")].map((el) => ["border-top-left-radius", "box-shadow", "border-top-width"].map((p) => getComputedStyle(el).getPropertyValue(p)));
  });
  expect(own).toEqual(inside);
});
