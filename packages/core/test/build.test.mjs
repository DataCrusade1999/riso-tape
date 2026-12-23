import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import postcss from "postcss";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import { ABOVE_FLOOR } from "../scripts/browser-floor.mjs";
import { FACES, SCRIPTS } from "../scripts/build-fonts.mjs";
import { checkCssVars } from "../scripts/check-css-vars.mjs";
import { cssValue, isDark, leaves, loadTokens, resolveValue, themeOf, TOKENS_PATH, varName } from "../scripts/tokens-lib.mjs";

const PKG = fileURLToPath(new URL("..", import.meta.url));
const dist = (p) => join(PKG, "dist", p);
const read = (p) => readFileSync(dist(p), "utf8");
const tree = loadTokens();
const all = leaves(tree);

const tokensCss = read("css/tokens.css");
const themeCss = read("css/theme.css");
const groundsCss = read("css/grounds.css");
const pageCss = existsSync(dist("css/page.css")) ? read("css/page.css") : "";
const tokensCssRoot = postcss.parse(tokensCss);
const themeRoot = postcss.parse(themeCss);

const declsOf = (selector) => {
  const out = new Map();
  tokensCssRoot.walkRules(selector, (rule) => rule.walkDecls(/^--/, (d) => out.set(d.prop, d.value)));
  return out;
};
const light = declsOf(":root");
const dark = declsOf('[data-theme="dark"]');
const bands = declsOf('[data-theme="bands"]');
const gazette = declsOf('[data-theme="gazette"]');
const NIGHT = { "bands-dark": '[data-theme="bands"]:where([data-scheme="dark"])', "gazette-dark": '[data-theme="gazette"]:where([data-scheme="dark"])' };
const bandsDark = declsOf(NIGHT["bands-dark"]);
const gazetteDark = declsOf(NIGHT["gazette-dark"]);

/** The other dark backgrounds, one entry each (data-rt-night). */
const nightOptions = [["dark", "night", tree.night], ["bands-dark", "band.night", tree.band.night], ["gazette-dark", "gazette.night", tree.gazette.night]].flatMap(
  ([theme, prim, night]) => Object.entries(night.option ?? {}).filter(([k]) => !k.startsWith("$")).map(([name, node]) => ({ theme, prim, name, node })),
);

const gazettePages = Object.entries(tree.gazette.page.option).map(([name, node]) => ({ name, node, night: node.$extensions?.["riso-tape"]?.night }));

const TYPOGRAPHY_LONGHANDS = ["font-family", "font-size", "font-weight", "letter-spacing", "line-height"];
const namesFor = ({ path, type }) =>
  type === "typography" ? TYPOGRAPHY_LONGHANDS.map((l) => `${varName(path)}-${l}`) : [varName(path)];

describe("build output", () => {
  it("writes every file the package exports", () => {
    for (const f of ["css/tokens.css", "css/theme.css", "css/grounds.css", "css/page.css", "tokens.js", "tokens.d.ts", "tokens.json"]) {
      expect(existsSync(dist(f)), f).toBe(true);
    }
    const pkg = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8"));
    for (const target of Object.values(pkg.exports).flatMap((e) => (typeof e === "string" ? [e] : Object.values(e)))) {
      // A subpath pattern ("./dist/css/fonts/*") must point at a folder that exists.
      if (target.startsWith("./dist/")) expect(existsSync(join(PKG, target.replace(/\*$/, ""))), target).toBe(true);
    }
  });

  it("copies tokens.json byte for byte", () => {
    expect(readFileSync(dist("tokens.json"))).toEqual(readFileSync(TOKENS_PATH));
  });

  it("prints the source's token count wherever the docs state it", () => {
    const doc = (f) => readFileSync(join(PKG, "..", "..", f), "utf8");
    const printed = {
      "README.md": doc("README.md").match(/\*\*(\d+) of them\*\*/)?.[1],
      "DESIGN.md": doc("DESIGN.md").match(/W3C Design Tokens format, (\d+) tokens/)?.[1],
    };
    for (const [file, n] of Object.entries(printed)) expect(Number(n), file).toBe(all.length);
  });

  it("assigns every top-level group exactly one tier in docs/tokens.md", () => {
    const guide = readFileSync(join(PKG, "..", "..", "docs", "tokens.md"), "utf8");
    const rows = guide.match(/^\| (Primitive|Semantic|Component) \|[^|]*\|/gm) ?? [];
    const listed = rows.flatMap((row) => [...row.split("|")[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]));
    const groups = Object.keys(tree).filter((k) => !k.startsWith("$"));
    expect(rows).toHaveLength(3);
    expect([...listed].sort()).toEqual([...groups].sort());
  });

  it("uses no CSS feature above the README's browser floor", () => {
    for (const [file, css] of Object.entries({ "tokens.css": tokensCss, "theme.css": themeCss, "grounds.css": groundsCss, "page.css": pageCss })) {
      expect(css.match(ABOVE_FLOOR)?.[0], file).toBeUndefined();
    }
  });
});

const SCRIPT_FAMILIES = Object.values(SCRIPTS).map(([, , family]) => family);

describe("css/fonts", () => {
  it("ships one self-hosted face for every web font the tokens name", () => {
    const families = all.filter((t) => t.path[0] === "font" && t.path[1] === "family").map((t) => t.token.$value);
    const named = new Set([
      ...families.map((stack) => stack[0]).filter((f) => !/^ui-|monospace|sans-serif/.test(f)),
      ...families.flat().filter((f) => /^(Anek|Noto) /.test(f)),
    ]);
    expect(new Set(Object.values({ ...FACES, ...SCRIPTS }).map(([, , family]) => family))).toEqual(named);
  });

  // DESIGN.md 14.4 (#263): a script's file holds that script and nothing Latin, so digits stay Bricolage.
  it("ships each Indian script alone, and puts its face first on a page in its languages", () => {
    for (const [slug, [, , family, subset, langs]] of Object.entries(SCRIPTS)) {
      const nodes = postcss.parse(read(`css/fonts/${slug}.css`)).nodes;
      const faces = nodes.filter((n) => n.name === "font-face");
      expect(faces, slug).toHaveLength(1);
      const decl = (prop) => faces[0].nodes.find((d) => d.prop === prop)?.value;
      expect(decl("src"), slug).toContain(`-${subset}-`);
      expect(decl("unicode-range"), slug).not.toMatch(/U\+00/);
      const rule = nodes.find((n) => n.type === "rule");
      expect(rule.selector, slug).toBe(langs.length > 1 ? `:root:is(${langs.map((l) => `:lang(${l})`).join(", ")})` : `:root:lang(${langs[0]})`);
      const stack = rule.nodes[0].value;
      expect(stack.startsWith(`"Bricolage Grotesque", "${family}", `), slug).toBe(true);
      for (const other of SCRIPT_FAMILIES) expect(stack.split(`"${other}"`), `${slug} ${other}`).toHaveLength(2);
    }
  });

  it("offers the width axis of an Anek face as a file of its own", () => {
    for (const slug of Object.keys(SCRIPTS).filter((s) => s.startsWith("anek-") && !s.endsWith("-wdth"))) {
      expect(read(`css/fonts/${slug}.css`), slug).not.toContain("font-stretch");
      expect(read(`css/fonts/${slug}-wdth.css`), slug).toContain("font-stretch: 75% 125%");
    }
  });

  it("points every @font-face at a woff2 file that exists, with font-display: swap", () => {
    for (const slug of Object.keys({ ...FACES, ...SCRIPTS })) {
      const css = read(`css/fonts/${slug}.css`);
      const faces = postcss.parse(css).nodes.filter((n) => n.type === "atrule" && n.name === "font-face");
      expect(faces.length, slug).toBeGreaterThan(0);
      for (const face of faces) {
        const decl = (prop) => face.nodes.find((d) => d.prop === prop)?.value;
        expect(decl("font-family"), slug).toBe(`"${{ ...FACES, ...SCRIPTS }[slug][2]}"`);
        expect(decl("font-display"), slug).toBe("swap");
        // Every file it names: a bundler stops at one that isn't there.
        const urls = [...decl("src").matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
        expect(urls, slug).toHaveLength(1);
        expect(urls[0], slug).toMatch(/^\.\.\/\.\.\/fonts\/[\w-]+\.woff2$/);
        expect(existsSync(join(PKG, "dist", "css", "fonts", urls[0])), urls[0]).toBe(true);
      }
      expect(existsSync(dist(`fonts/${slug}.LICENSE.txt`)), slug).toBe(true);
    }
  });
});

describe("css/tokens.css", () => {
  it("parses as CSS", () => {
    expect(tokensCssRoot.nodes.length).toBeGreaterThan(0);
  });

  it("declares every token, light ones in :root and dark, bands and gazette roles in their [data-theme] blocks", () => {
    for (const t of all) {
      const target = { dark, bands, gazette, "bands-dark": bandsDark, "gazette-dark": gazetteDark }[themeOf(t.path)] ?? light;
      for (const name of namesFor(t)) expect(target.has(name), `${t.path.join(".")} -> ${name}`).toBe(true);
    }
  });

  it("declares nothing that is not a token", () => {
    const expected = new Set(all.flatMap(namesFor));
    for (const name of [...light.keys(), ...dark.keys(), ...bands.keys(), ...gazette.keys(), ...bandsDark.keys(), ...gazetteDark.keys()]) expect(expected.has(name), name).toBe(true);
  });

  it("gives bands exactly the light roles, under the same names", () => {
    const lightRoles = all.filter((t) => themeOf(t.path) === "light").map((t) => varName(t.path)).sort();
    expect([...bands.keys()].sort()).toEqual(lightRoles);
  });

  it("gives gazette exactly the light roles, under the same names, from the gazette, ground, ink and data tokens", () => {
    const lightRoles = all.filter((t) => themeOf(t.path) === "light").map((t) => varName(t.path)).sort();
    expect([...gazette.keys()].sort()).toEqual(lightRoles);
    for (const [name, value] of gazette) expect(value, name).toMatch(/^var\(--rt-(gazette|ground-gazette|ink|data)-/);
  });

  it("gives dark roles the same names as the light roles they override", () => {
    const darkNames = [...dark.keys()];
    expect(darkNames.length).toBe(all.filter((t) => isDark(t.path)).length);
    for (const name of darkNames) expect(light.has(name), name).toBe(true);
  });

  it("ships dark only where a site asks for it: native controls go dark with it, and the device never decides", () => {
    const rule = tokensCssRoot.nodes.find((n) => n.type === "rule" && n.selector === '[data-theme="dark"]');
    expect(rule.nodes.find((n) => n.prop === "color-scheme")?.value).toBe("dark");
    expect(tokensCss).not.toMatch(/not shipped/);
    expect(tokensCss).not.toMatch(/prefers-color-scheme/);
  });

  // A light section in a dark page has the same data-theme and no scheme, so every role the dark form
  // changes has to stand in the light block too, or it would leak through.
  it.each([["bands", bands, bandsDark], ["gazette", gazette, gazetteDark]])("gives %s a dark form of the same roles, which its light form can take back", (theme, lit, night) => {
    const chrome = [...dark.keys()].sort();
    expect([...night.keys()].sort()).toEqual(chrome);
    for (const name of night.keys()) expect(lit.has(name), name).toBe(true);
    const scheme = (sel) => tokensCssRoot.nodes.find((n) => n.type === "rule" && n.selector === sel).nodes.find((n) => n.prop === "color-scheme")?.value;
    expect(scheme(NIGHT[`${theme}-dark`])).toBe("dark");
    expect(scheme(`[data-theme="${theme}"]`)).toBe("light");
  });

  it("turns a dark form to another background with data-rt-night, and what follows its colours too", () => {
    expect(nightOptions.map((o) => `${o.theme}: ${o.name}`)).toEqual([
      ...["navy-ink", "black-card", "charcoal", "deep-blue", "plum", "electric-ultramarine", "orchid-ink", "royal-violet", "burnt-umber", "oxblood-ink", "lacquer-vermilion"].map((n) => `dark: ${n}`),
      ...["ultraviolet", "berry", "violet-blue", "club-fuchsia", "strobe-blue", "arcade-cobalt", "abyssal-teal", "pine-velvet", "acid-chartreuse", "cassette-amber", "carnival-vermilion", "crimson-vinyl"].map((n) => `bands-dark: ${n}`),
      ...["mulberry", "deep-teal", "carbon", "night-lilac", "brass-ledger", "prussian-ledger", "mahogany-folio", "aubergine-file", "carmine-archive"].map((n) => `gazette-dark: ${n}`),
    ]);
    for (const { theme, prim, name, node } of nightOptions) {
      const css = prim.replace(".", "-");
      const page = gazettePages.find((p) => theme === "gazette-dark" && p.night === name);
      const paired = page ? `, [data-rt-page="${page.name}"]:not([data-rt-night])` : "";
      const set = declsOf(`${NIGHT[theme] ?? '[data-theme="dark"]'}:where([data-rt-night="${name}"]${paired})`);
      const leavesOf = Object.keys(node).filter((k) => !k.startsWith("$"));
      expect(leavesOf.slice(0, 3)).toEqual(["ground", "raised", "sunk"]);
      for (const leaf of leavesOf) expect(set.get(`--rt-${css}-${leaf}`), `${name} ${leaf}`).toBe(`var(--rt-${css}-option-${name}-${leaf})`);
      // var() resolves on :root, so a token that points at one of them stands here again.
      for (const [token, value] of light)
        if (leavesOf.some((leaf) => value === `var(--rt-${css}-${leaf})`)) expect(set.get(token), `${name} ${token}`).toBe(value);
    }
    expect(declsOf(`${NIGHT["gazette-dark"]}:where([data-rt-night="mulberry"])`).has("--rt-ground-gazette-night-surface")).toBe(true);
  });

  it("turns Gazette's page to another with data-rt-page, and names its dark partner", () => {
    expect(gazettePages.map((p) => `${p.name}: ${p.night}`)).toEqual([
      "lilac: night-lilac",
      "citron: brass-ledger",
      "blueprint-aqua: prussian-ledger",
      "tangerine: mahogany-folio",
      "orchid-stamp: aubergine-file",
      "peony: carmine-archive",
      "pistachio: undefined",
    ]);
    for (const { name, night } of gazettePages) {
      expect([...declsOf(`[data-theme="gazette"]:where([data-rt-page="${name}"])`)], name).toEqual([["--rt-ground-gazette-surface", `var(--rt-gazette-page-option-${name})`]]);
      if (night) expect(tree.gazette.night.option, name).toHaveProperty(night);
    }
  });

  it("gives a light section inside a dark page the light roles back", () => {
    const back = declsOf('[data-theme="light"]');
    const roles = all.filter((t) => themeOf(t.path) === "light").map((t) => varName(t.path));
    expect([...back.keys()].sort()).toEqual(roles.sort());
    for (const [name, value] of back) expect(value, name).toBe(light.get(name));
    const rule = tokensCssRoot.nodes.find((n) => n.type === "rule" && n.selector === '[data-theme="light"]');
    expect(rule.nodes.find((n) => n.prop === "color-scheme")?.value).toBe("light");
  });

  it("keeps aliases as var() references", () => {
    expect(light.get("--rt-ink-blue")).toBe("#0078bf");
    expect(light.get("--rt-color-text-primary")).toBe("var(--rt-ink-navy)");
    expect(dark.get("--rt-color-text-primary")).toBe("var(--rt-paper-base)");
    expect(light.get("--rt-shadow-rest")).toBe("4px 4px 0px 0px var(--rt-color-shadow-primary)");
    expect(light.get("--rt-typography-desktop-h1-font-family")).toBe("var(--rt-font-family-text)");
  });

  it("honours the css override extension", () => {
    expect(light.get("--rt-layout-measure-prose")).toBe("68ch");
    const overrides = all.filter((t) => t.token.$extensions?.["riso-tape"]?.css !== undefined);
    expect(overrides.length).toBeGreaterThan(0);
    for (const t of overrides) expect(light.get(varName(t.path)), t.path.join(".")).toBe(String(t.token.$extensions["riso-tape"].css));
  });

  it("writes font stacks and easings as CSS", () => {
    expect(light.get("--rt-font-family-text")).toBe(["Bricolage Grotesque", ...new Set(SCRIPT_FAMILIES), "Trebuchet MS"].map((f) => `"${f}"`).join(", ") + ", sans-serif");
    expect(light.get("--rt-motion-easing-standard")).toBe("cubic-bezier(0.25, 0.1, 0.25, 1)");
  });
});

describe("no unresolved aliases", () => {
  // dist/tokens.json is the verbatim source, so it keeps its {alias} strings on purpose.
  const outputs = { "css/tokens.css": tokensCss, "css/theme.css": themeCss, "css/grounds.css": groundsCss, "tokens.js": read("tokens.js"), "tokens.d.ts": read("tokens.d.ts") };
  for (const [file, text] of Object.entries(outputs)) {
    it(`${file} has no {alias} strings`, () => {
      expect(text).not.toMatch(/\{[a-z0-9][a-z0-9.-]*\}/i);
    });
  }

  it("every var() in tokens.css and theme.css points at a declared variable", () => {
    const declared = new Set([...light.keys(), ...dark.keys()]);
    for (const [file, text] of [["tokens.css", tokensCss], ["theme.css", themeCss]]) {
      for (const [, name] of text.matchAll(/var\((--[a-z0-9-]+)/gi)) expect(declared.has(name), `${file}: ${name}`).toBe(true);
    }
  });
});

describe("css/page.css", () => {
  const root = postcss.parse(pageCss);

  it.each(["README.md", "packages/core/README.md"])("%s imports it in every setup block that imports the tokens", (file) => {
    const doc = readFileSync(join(PKG, "..", "..", file), "utf8");
    const blocks = [...doc.matchAll(/```css\r?\n([\s\S]*?)```/g)].map((m) => m[1]).filter((b) => b.includes("css/tokens.css"));
    expect(blocks.length).toBeGreaterThan(1);
    for (const b of blocks) expect(b).toContain("css/page.css");
  });

  // Without the order, riso-tape's layer comes before Tailwind's base and Preflight sets the page's face.
  it.each(["README.md", "packages/core/README.md"])("%s declares the layer order in every block that imports it with Tailwind", (file) => {
    const doc = readFileSync(join(PKG, "..", "..", file), "utf8");
    const blocks = [...doc.matchAll(/```css\r?\n([\s\S]*?)```/g)].map((m) => m[1]).filter((b) => b.includes("css/page.css") && b.includes('"tailwindcss"'));
    expect(blocks.length).toBeGreaterThan(0);
    for (const b of blocks) {
      const order = b.indexOf("@layer theme, base, riso-tape, components, utilities;");
      expect(order).toBeGreaterThanOrEqual(0);
      expect(order).toBeLessThan(b.indexOf("@import"));
    }
  });

  it("is exported", () => {
    const pkg = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8"));
    expect(pkg.exports["./css/page.css"]).toBe("./dist/css/page.css");
  });

  it("gives the page its ground, ink and text face from the theme's roles", () => {
    const decls = {};
    root.walkRules("html", (r) => r.walkDecls((d) => (decls[d.prop] = d.value)));
    expect(decls).toEqual({
      "background-color": "var(--rt-color-surface-page)",
      color: "var(--rt-color-text-primary)",
      "font-family": "var(--rt-font-family-text)",
    });
    expect(checkCssVars({ files: { "page.css": pageCss }, tokenCss: tokensCss, groundsCss })).toEqual([]);
  });

  it("styles html and body only, inside the riso-tape layer, so a ground on body and a site's own CSS win", () => {
    const top = root.nodes.filter((n) => n.type !== "comment");
    expect(top.map((n) => `${n.type} ${n.name} ${n.params}`)).toEqual(["atrule layer riso-tape.page"]);
    const selectors = [];
    root.walkRules((r) => selectors.push(...r.selectors));
    expect(selectors.sort()).toEqual(["body", "html"]);
  });
});

// var() resolves where it is declared, so a token that follows a colour role has to be declared
// again where a theme starts, or a themed section keeps the page's shadows and badge.
describe("a theme on one section", () => {
  it("declares every token that follows a colour role again, and nothing else", () => {
    const css = readFileSync(join(PKG, "dist/css/tokens.css"), "utf8");
    const block = (sel) => {
      const from = css.indexOf(`${sel} {`);
      expect(from, sel).toBeGreaterThanOrEqual(0);
      return new Map([...css.slice(from, css.indexOf("\n}", from)).matchAll(/^\s+(--rt-[\w-]+): ([^;]+);/gm)].map((m) => [m[1], m[2]]));
    };
    const root = block(":root");
    const follows = (name) => name.startsWith("--rt-color-") || [...(root.get(name) ?? "").matchAll(/var\((--rt-[\w-]+)/g)].some((m) => follows(m[1]));
    const expected = [...root].filter(([name]) => !name.startsWith("--rt-color-") && follows(name));
    expect(expected.map(([n]) => n)).toContain("--rt-shadow-panel");
    expect(expected.map(([n]) => n)).toContain("--rt-component-badge-live-bg");
    expect([...block(":where([data-theme])")]).toEqual(expected);
  });
});

describe("css/grounds.css", () => {
  const root = postcss.parse(groundsCss);
  const ROLES = ["surface", "text", "link", "border", "shadow", "blend"].map((r) => `--rt-ground-${r}`);
  const rule = (selector) => {
    let found;
    root.walkRules((r) => {
      if (r.selectors.includes(selector)) found = r;
    });
    return found;
  };
  const props = (r) => new Set(r.nodes.filter((n) => n.type === "decl").map((d) => d.prop));
  // A ground with `nightOf` is another ground's dark form, not a name a page can ask for.
  const nightOf = (n) => tree.ground[n].surface.$extensions?.["riso-tape"]?.nightOf;
  const grounds = Object.keys(tree.ground).filter((k) => !k.startsWith("$") && !nightOf(k));
  const nights = Object.keys(tree.ground).filter((k) => !k.startsWith("$") && nightOf(k));

  it("turns Aurora and the Gazette page to their night forms with the scheme, at any depth", () => {
    expect(nights.map((n) => [n, nightOf(n)])).toEqual([["aurora-night", "aurora"], ["gazette-night", "gazette"]]);
    const reset = root.nodes.find((n) => n.type === "rule" && n.selector === "[data-theme]");
    for (const n of nights) {
      const day = nightOf(n);
      const theme = tree.ground[n].surface.$extensions["riso-tape"].theme;
      const set = props(rule(NIGHT[`${theme}-dark`]));
      const r = rule(`[data-rt-ground="${day}"]`);
      expect(rule(`[data-rt-ground="${n}"]`), n).toBeUndefined();
      for (const role of ROLES.map((x) => x.replace("--rt-ground-", ""))) {
        const knob = `--_night-${day}-${role}`;
        expect(r.nodes.find((d) => d.prop === `--rt-ground-${role}`).value, knob).toMatch(new RegExp(`^var\\(${knob}, `));
        expect(set.has(knob), knob).toBe(true);
        // A light section inside the dark page starts again from the day ground.
        expect(reset.nodes.find((d) => d.prop === knob)?.value, knob).toBe("initial");
      }
    }
    expect(rule('[data-rt-ground="aurora"]').nodes.find((d) => d.prop === "background-image").value).toMatch(/^var\(--_night-aurora-image, /);
  });

  it("keeps paper as the default: :root carries the paper roles", () => {
    const r = rule(":root");
    expect(r.selectors).toContain('[data-rt-ground="paper"]');
    for (const role of ROLES) expect(props(r).has(role), role).toBe(true);
    for (const d of r.nodes) if (d.prop !== "--rt-ground-blend") expect(d.value).toMatch(/^var\(--rt-ground-paper-/);
  });

  it("draws each Bands ground's pattern from band and ink tokens only, one size and position per layer", () => {
    const bandsGrounds = grounds.filter((n) => tree.ground[n].surface.$extensions?.["riso-tape"]?.theme === "bands");
    expect(bandsGrounds).toEqual(["aurora", "lilac-pop", "tangerine", "ultraviolet", "holo", "stripes"]);
    for (const name of bandsGrounds) {
      const decls = new Map(rule(`[data-rt-ground="${name}"]`).nodes.filter((n) => n.type === "decl").map((d) => [d.prop, d.value]));
      const image = decls.get("background-image");
      expect(image, name).toMatch(/gradient\(/);
      expect(image, name).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
      for (const [, v] of image.matchAll(/var\((--[\w-]+)\)/g)) expect(v, `${name}: ${v}`).toMatch(/^--rt-(band|ink|paper)-/);
      const layers = image.split(/,\s*(?=(?:repeating-)?(?:radial|linear)-gradient)/).length;
      for (const prop of ["background-size", "background-position"]) {
        if (decls.has(prop)) expect(decls.get(prop).split(/,\s*/), `${name} ${prop}`).toHaveLength(layers);
      }
    }
  });

  it("draws the split fountain from gazette tokens only, mixed in OKLab", () => {
    const gazetteGrounds = grounds.filter((n) => tree.ground[n].surface.$extensions?.["riso-tape"]?.theme === "gazette");
    expect(gazetteGrounds).toEqual(["gazette", "split-fountain"]);
    const image = rule('[data-rt-ground="split-fountain"]').nodes.find((d) => d.prop === "background-image").value;
    expect(image).toMatch(/^linear-gradient\(in oklab /);
    expect(image).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    for (const [, v] of image.matchAll(/var\((--[\w-]+)\)/g)) expect(v).toMatch(/^--rt-gazette-/);
  });

  it("sets the page colour in one token: the Gazette page role follows the gazette ground", () => {
    expect(tree.color.gazette.surface.page.$value).toBe("{ground.gazette.surface}");
    expect(resolveValue(tree, "color.gazette.surface.page")).toBe(resolveValue(tree, "ground.gazette.surface"));
  });

  it("under Gazette, points the default ground and every label at the Gazette roles, not paper and navy", () => {
    const r = rule('[data-theme="gazette"]');
    expect(r?.selectors).toEqual(['[data-theme="gazette"]', '[data-theme="gazette"] [data-rt-ground-label]']);
    for (const role of ROLES) expect(props(r).has(role), role).toBe(true);
    for (const d of r.nodes.filter((n) => n.type === "decl" && n.prop !== "--rt-ground-blend")) {
      const [, target] = d.value.match(/^var\((--rt-color-[\w-]+)\)$/) ?? [];
      expect(gazette.get(target), `${d.prop}: ${d.value}`).toMatch(/^var\(--rt-gazette-/);
    }
  });

  it.each(['[data-theme="dark"]', ...Object.values(NIGHT)])("under %s, points the default ground and every label at the dark roles, printed with screen", (scope) => {
    // A label in a section with another theme inside the dark one keeps that theme's paper.
    const self = scope;
    const label = `${scope} [data-rt-ground-label]:not(:where(${scope} [data-theme]:not(${scope}) *))`;
    const r = rule(label);
    // The theme's own selector weighs one attribute, so a data-rt-ground on the same element wins.
    expect(r?.selectors).toEqual([self, label]);
    for (const role of ROLES) expect(props(r).has(role), role).toBe(true);
    for (const d of r.nodes.filter((n) => n.type === "decl"))
      if (d.prop === "--rt-ground-blend") expect(d.value).toBe("screen");
      else expect(dark.has(d.value.match(/^var\((--rt-color-[\w-]+)\)$/)?.[1]), `${d.prop}: ${d.value}`).toBe(true);
  });

  it("gives a light or Bands section inside a dark page the paper ground back, and lets it pick its own ground", () => {
    expect(rule(":root").selectors).toEqual(expect.arrayContaining(['[data-theme="light"]', '[data-theme="bands"]']));
    const at = (sel) => root.nodes.indexOf(rule(sel));
    expect(at('[data-theme="light"]')).toBeLessThan(at('[data-rt-ground="sky"]'));
    expect(at('[data-theme="dark"]')).toBeLessThan(at('[data-rt-ground="overprint"]'));
  });

  it("gives every ground in the tokens a selector that sets all its roles", () => {
    for (const name of grounds) {
      const r = rule(`[data-rt-ground="${name}"]`);
      expect(r, name).toBeDefined();
      for (const role of ROLES) expect(props(r).has(role), `${name} ${role}`).toBe(true);
    }
  });

  it("draws the screens from the dither tokens", () => {
    for (const name of grounds.filter((n) => n.startsWith("screen-"))) {
      const r = rule(`[data-rt-ground="${name}"]`);
      const image = r.nodes.find((d) => d.prop === "background-image").value;
      expect(image, name).toMatch(/var\(--rt-dither-dot-/);
      expect(r.nodes.find((d) => d.prop === "background-size").value, name).toMatch(/var\(--rt-dither-pitch-/);
    }
  });

  it("lets a site bring its own surface: the custom inks never set one", () => {
    for (const name of ["custom-light", "custom-dark"]) {
      const p = props(rule(`[data-rt-ground="${name}"]`));
      expect(p.has("--rt-ground-surface"), name).toBe(false);
      expect(p.has("--rt-ground-text"), name).toBe(true);
    }
  });

  it("gives links on a ground the ground's link ink", () => {
    const r = rule("[data-rt-ground] a:not([class])");
    expect(r?.selectors).toContain("[data-rt-ground-label] a:not([class])");
    expect(r.nodes.find((d) => d.prop === "color").value).toBe("var(--rt-ground-link)");
  });

  it("points every var() at a token or a ground role", () => {
    const declared = new Set([...light.keys(), ...ROLES]);
    for (const [, name] of groundsCss.matchAll(/var\((--[a-z0-9-]+)/gi)) expect(declared.has(name), name).toBe(true);
  });
});

// Tailwind's own theme sets the spacing base; theme.css no longer does.
const TAILWIND_SPACING = "@theme { --spacing: 0.25rem; }";

describe("css/theme.css", () => {
  const atRules = [];
  themeRoot.walkAtRules("theme", (r) => atRules.push(r));

  it("has an inline @theme block and a plain one for breakpoints", () => {
    expect(atRules.map((r) => r.params).sort()).toEqual(["", "inline"]);
  });

  it("maps tokens to Tailwind namespaces without inventing any", () => {
    const names = [];
    themeRoot.walkDecls((d) => names.push(d.prop));
    expect(names.length).toBeGreaterThan(100);
    for (const n of names) expect(n, n).toMatch(/^--(color|font|text|radius|shadow|breakpoint|ease)-/);
    expect(names).toContain("--color-ink-blue");
    expect(names).toContain("--color-surface-page");
    expect(names).toContain("--shadow-rest");
    expect(new Set(names).size).toBe(names.length);
    expect(themeCss).not.toMatch(/--rt-[a-z0-9-]+\s*:/);
  });

  it("keeps breakpoints literal and everything else a var()", () => {
    const plain = atRules.find((r) => r.params === "");
    plain.walkDecls((d) => expect(d.value, d.prop).toMatch(/^\d+px$/));
    expect(plain.nodes.map((d) => d.prop)).toContain("--breakpoint-md");
    atRules.find((r) => r.params === "inline").walkDecls((d) => expect(d.value, d.prop).toMatch(/^var\(--rt-[a-z0-9-]+\)$/));
  });

  it("compiles under Tailwind v4 into utilities that follow the tokens", async () => {
    const compiler = await compile(`${TAILWIND_SPACING}\n${themeCss}\n@tailwind utilities;`);
    const css = compiler.build(["bg-surface-page", "text-ink-navy", "shadow-rest", "rounded-md", "md:p-16", "text-h1", "font-text"]);
    expect(css).toContain("background-color: var(--rt-color-surface-page)");
    expect(css).toContain("var(--rt-ink-navy)");
    expect(css).toContain("--tw-shadow: var(--rt-shadow-rest)");
    expect(css).toContain("@media (width >= 900px)");
    expect(css).toContain("font-size: var(--rt-typography-desktop-h1-font-size)");
  });

  it("leaves Tailwind's spacing scale alone, and every space step has a default utility", async () => {
    expect(themeCss).not.toMatch(/--spacing/);
    const compiler = await compile(`${TAILWIND_SPACING}\n${themeCss}\n@tailwind utilities;`);
    expect(compiler.build(["p-4"])).toContain("padding: calc(var(--spacing) * 4)");
    const steps = all.filter((t) => t.path[0] === "space");
    expect(steps.length).toBeGreaterThan(10);
    for (const t of steps) {
      const px = parseFloat(cssValue(t.token.$value));
      expect(px % 2, t.path.join(".")).toBe(0);
    }
  });
});

describe("tokens module", () => {
  it("exports resolved values, nested by path", async () => {
    const { tokens, default: def } = await import(pathToFileURL(dist("tokens.js")).href);
    expect(def).toBe(tokens);
    expect(tokens.ink.blue).toBe("#0078bf");
    expect(tokens.color.light.text.primary).toBe("#1d2340");
    expect(tokens.color.dark.text.primary).toBe("#f1f2ee");
    expect(tokens.shadow.rest.color).toBe("#0078bf");
    expect(tokens.typography.desktop.h1.fontFamily).toEqual(["Bricolage Grotesque", ...new Set(SCRIPT_FAMILIES), "Trebuchet MS", "sans-serif"]);
    for (const t of all) {
      if (t.type === "typography" || t.type === "shadow") continue; // composites hold aliases resolveValue does not follow
      let node = tokens;
      for (const k of t.path) node = node[k];
      expect(node, t.path.join(".")).toEqual(resolveValue(tree, t.path.join(".")));
    }
  });

  it("writes DTCG 2025.10 object forms for colours, dimensions and durations", () => {
    const forms = { color: "colorSpace", dimension: "unit", duration: "unit" };
    for (const t of all) {
      const v = t.token.$value;
      if (!(t.type in forms) || (typeof v === "string" && v.startsWith("{"))) continue;
      expect(v, t.path.join(".")).toHaveProperty(forms[t.type]);
    }
    expect(cssValue({ value: 16, unit: "px" })).toBe("16px");
    expect(cssValue({ colorSpace: "srgb", components: [0, 0.4706, 0.749], hex: "#0078bf" })).toBe("#0078bf");
    expect(() => cssValue({ colorSpace: "srgb", components: [0, 0, 0] })).toThrow(/hex/);
  });

  it("types the same values", () => {
    const dts = read("tokens.d.ts");
    expect(dts).toContain('readonly "blue": "#0078bf";');
    expect(dts).toContain("export declare const tokens:");
    expect(dts).toContain("export type Tokens = typeof tokens;");
  });
});

describe("contrast check", () => {
  const script = join(PKG, "scripts/contrast.mjs");
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  const tmpPairs = (pairs) => {
    const file = join(mkdtempSync(join(tmpdir(), "riso-contrast-")), "pairs.json");
    writeFileSync(file, JSON.stringify(pairs));
    return file;
  };

  it("passes on the spec's pairs", () => {
    const r = run();
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toContain("navy on paper");
    expect(r.stdout).toMatch(/0 failing/);
  });

  it("covers every row of the DESIGN.md 2.3 table and the dark paragraph, with the printed ratios", () => {
    const md = readFileSync(join(PKG, "../../DESIGN.md"), "utf8");
    const section = md.slice(md.indexOf("### 2.3 Contrast"), md.indexOf("### 2.4"));
    const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
    const byId = new Map(pairs.map((p) => [p.id, p]));
    let rows = 0;
    for (const line of section.split("\n")) {
      const cells = line.split("|").map((c) => c.trim());
      if (cells.length < 4 || !/^\d/.test(cells[2])) continue;
      const ids = cells[1].split(", ");
      const printed = cells[2].split(", ").map(Number);
      const ratios = printed.length === 1 ? ids.map(() => printed[0]) : printed; // "4.21" covers both directions
      expect(ids.length, line).toBe(ratios.length);
      ids.forEach((id, i) => {
        rows++;
        expect(byId.has(id), `no pair for table row "${id}"`).toBe(true);
        expect(byId.get(id).spec, id).toBe(ratios[i]);
      });
    }
    expect(rows).toBe(32);
    const dark = section.slice(section.indexOf("Dark:"));
    for (const [, a, b, ratio] of dark.matchAll(/(?:^|[.,:]\s+)(?:Night )?(\w+) on (?:screened )?(\w+) (\d+\.\d+)/g)) {
      expect(pairs.some((p) => p.spec === Number(ratio)), `dark ${a} on ${b} ${ratio}`).toBe(true);
    }
  });

  it("covers every row of the DESIGN.md 13.1 Bands table, with the printed ratios", () => {
    const md = readFileSync(join(PKG, "../../DESIGN.md"), "utf8");
    const section = md.slice(md.indexOf("### 13.1 Palette"), md.indexOf("### 13.2"));
    const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
    const byId = new Map(pairs.map((p) => [p.id, p]));
    let rows = 0;
    for (const line of section.split("\n")) {
      const cells = line.split("|").map((c) => c.trim());
      if (cells.length < 4 || !/^\d+\.\d+$/.test(cells[2])) continue;
      rows++;
      const pair = byId.get(`bands: ${cells[1]}`);
      expect(pair, `no pair for Bands row "${cells[1]}"`).toBeDefined();
      expect(pair.theme).toBe("bands");
      expect(pair.spec, cells[1]).toBe(Number(cells[2]));
    }
    expect(rows).toBe(pairs.filter((p) => p.theme === "bands").length);
  });

  it("covers every row of the DESIGN.md 14.1 Gazette table, with the printed ratios", () => {
    const md = readFileSync(join(PKG, "../../DESIGN.md"), "utf8");
    const section = md.slice(md.indexOf("### 14.1 Palette"), md.indexOf("### 14.2"));
    const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
    const byId = new Map(pairs.map((p) => [p.id, p]));
    let rows = 0;
    for (const line of section.split("\n")) {
      const cells = line.split("|").map((c) => c.trim());
      if (cells.length < 4 || !/^\d+\.\d+$/.test(cells[2])) continue;
      rows++;
      const pair = byId.get(`gazette: ${cells[1]}`);
      expect(pair, `no pair for Gazette row "${cells[1]}"`).toBeDefined();
      expect(pair.theme).toBe("gazette");
      expect(pair.spec, cells[1]).toBe(Number(cells[2]));
      expect(Boolean(pair.banned), cells[1]).toBe(cells[3].startsWith("Banned"));
    }
    expect(rows).toBe(pairs.filter((p) => p.theme === "gazette").length);
  });

  it("gates the words on every other Gazette page, and prints them in DESIGN.md 14.2", () => {
    const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
    const md = readFileSync(join(PKG, "../../DESIGN.md"), "utf8");
    for (const { name, night } of gazettePages) {
      const bg = `gazette.page.option.${name}`;
      const own = pairs.filter((p) => p.bg === bg);
      expect(own.map((p) => p.fg), name).toEqual(["gazette.carbon", "gazette.graphite", "gazette.dim", "gazette.press-blue"]);
      for (const p of own) expect(p.min, p.id).toBe(4.5);
      const row = [`\`${name}\``, `\`${resolveValue(tree, bg).toUpperCase()}\``, ...own.map((p) => p.spec.toFixed(2)), night ? `\`${night}\`` : "the default"];
      expect(md, name).toContain(`| ${row.join(" | ")} |`);
    }
  });

  // Text on a gradient is measured on its brightest spots (the Aurora glows), not only its base.
  it("gates the words of both dark forms on every surface, and on each Aurora glow", () => {
    const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
    const has = (theme, fg, bg) => pairs.some((p) => p.theme === theme && p.fg === fg && p.bg === bg && !p.banned && p.min >= 4.5);
    const role = (theme, name) => tree.color[theme][name[0]][name[1]].$value.slice(1, -1);
    const WORDS = [["text", "primary"], ["text", "secondary"], ["text", "disabled"], ["link", "default"]];
    for (const [theme, prim] of [["bands-dark", "band"], ["gazette-dark", "gazette"]]) {
      const glows = Object.keys(tree[prim].night).filter((k) => k.startsWith("glow-"));
      expect(glows.length).toBe(theme === "bands-dark" ? 3 : 0);
      for (const w of WORDS)
        for (const s of ["ground", "raised", "sunk", ...glows]) expect(has(theme, role(theme, w), `${prim}.night.${s}`), `${theme}: ${role(theme, w)} on ${s}`).toBe(true);
    }
  });

  // Lighter surfaces are harder on light words, so the panel stands for all three. Overprint's dim
  // never sits on a panel (2.3), in its default background either.
  it("gates the inks on every other dark background, and prints them in DESIGN.md", () => {
    const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
    const md = readFileSync(join(PKG, "../../DESIGN.md"), "utf8");
    for (const { theme, prim, name, node } of nightOptions) {
      const hex = (leaf) => node[leaf].$value.hex;
      const luma = (leaf) => node[leaf].$value.components.reduce((sum, c, i) => sum + [0.2126, 0.7152, 0.0722][i] * c ** 2.2, 0);
      expect(luma("raised"), name).toBeGreaterThan(luma("ground"));
      expect(luma("ground"), name).toBeGreaterThan(luma("sunk"));
      const own = pairs.filter((p) => typeof p.bg === "string" && p.bg.startsWith(`${prim}.option.${name}.`));
      for (const word of [["text", "primary"], ["text", "secondary"], ["text", "disabled"], ["link", "default"]]) {
        const role = tree.color[theme][word[0]][word[1]].$value.slice(1, -1);
        const fg = role === `${prim}.dim` && node.dim ? `${prim}.option.${name}.dim` : role;
        const bg = `${prim}.option.${name}.${role === "night.dim" ? "ground" : "raised"}`;
        expect(own.some((p) => p.fg === fg && p.bg === bg && !p.banned && p.min >= 4.5), `${name}: ${fg} on ${bg}`).toBe(true);
      }
      const row = ["ground", "raised", "sunk"].map((l) => `\`${hex(l).toUpperCase()}\``).concat(own.map((p) => p.spec.toFixed(2)));
      expect(md, name).toContain(`| \`${name}\` | ${row.join(" | ")} |`);
    }
  });

  it("fails a deliberately bad pair", () => {
    const file = tmpPairs([{ id: "pink on paper as body text", theme: "light", fg: "ink.pink", bg: "paper.base", spec: 2.74, min: 4.5, use: "test" }]);
    const r = run(file);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("FAIL pink on paper as body text");
  });

  it("fails when a pair's spec ratio no longer matches the tokens", () => {
    const file = tmpPairs([{ id: "stale", theme: "light", fg: "ink.navy", bg: "paper.base", spec: 9.0, min: 4.5, use: "test" }]);
    const r = run(file);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("DRIFT stale");
  });

  it("fails on a gated pair with no minimum", () => {
    const file = tmpPairs([{ id: "no min", theme: "light", fg: "ink.deep", bg: "ink.sky", spec: 4.07, use: "test" }]);
    const r = run(file);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('Pair "no min" is gated but has no numeric min');
  });

  it("fails on a token path that does not exist", () => {
    const file = tmpPairs([{ id: "typo", theme: "light", fg: "ink.navvy", bg: "paper.base", spec: 1, min: 4.5, use: "test" }]);
    const r = run(file);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("ink.navvy");
  });

  it("reads screen pairings from the ground and dither tokens", async () => {
    const { checkPairs } = await import("../scripts/contrast.mjs");
    const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
    const link = pairs.find((p) => p.id === "deep on blue screen");
    expect(link.bg).toEqual({ ground: "screen-blue", screen: true });
    // Opaque dots: deep ink sits on solid blue, which must fail the gate.
    const opaque = structuredClone(tree);
    opaque.dither.shade.light.$value = 1;
    const [r] = checkPairs([link], opaque);
    expect(r.computed).toBeCloseTo(1.66, 2);
    expect(r.status).toBe("FAIL");
    // A ground whose link ink changes is followed too.
    const relinked = structuredClone(tree);
    relinked.ground["screen-blue"].link.$value = "{ink.pink}";
    expect(checkPairs([link], relinked)[0].status).toBe("FAIL");
    // A shade that is not an opacity stops the gate instead of passing as NaN.
    const garbled = structuredClone(tree);
    garbled.dither.shade.light.$value = "lots";
    expect(() => checkPairs([link], garbled)).toThrow(/dither.shade.light/);
  });

  it("computes WCAG ratios", async () => {
    const { ratio, parseHex } = await import("../scripts/contrast.mjs");
    expect(ratio(parseHex("#000000"), parseHex("#ffffff"))).toBeCloseTo(21, 5);
    expect(ratio(parseHex("#777777"), parseHex("#ffffff"))).toBeCloseTo(4.48, 2);
  });
});
