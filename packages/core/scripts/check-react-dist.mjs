// Post-build gate for dist/react (docs/plans/react-components.md 1.4):
// 1. a chunk built from a "use client" source starts with exactly one "use client"; no other chunk has one;
// 2. a server-safe source (no directive) imports nothing from radix-ui or cmdk and no React hook,
//    so a file that gained a hook but not the directive fails here;
// 3. no JS chunk imports CSS;
// 4. styles.css exists and is under the size cap;
// 5. the built CSS has none of the banned patterns (DESIGN.md bans), and every file that animates
//    also has a prefers-reduced-motion block and a [data-reduce-motion="true"] rule.
import { gzipSync } from "node:zlib";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { isClientSource, moduleId, sourceFiles } from "./react-build-options.mjs";
import { ABOVE_FLOOR } from "./browser-floor.mjs";
import { leaves, loadTokens, resolveValue, varName } from "./tokens-lib.mjs";

// Every colour variable whose value, in either theme, is a pink or red ink: pink never carries
// text and red text is banned (DESIGN.md 8), so none of these may be a `color:` value.
export function textBannedVars(tree = loadTokens()) {
  const value = (l) => String(resolveValue(tree, l.path.join("."))).toLowerCase();
  const inks = new Set(leaves(tree).filter((l) => l.path[0] === "ink" && /pink|red/.test(l.path.at(-1))).map(value));
  return new Set(leaves(tree).filter((l) => l.type === "color" && inks.has(value(l))).map((l) => varName(l.path)));
}

// Colours come from variables. Literal colours are banned: hex, colour functions and the CSS
// named colours. Keywords such as transparent, currentColor and the forced-colours system colours
// (Canvas, CanvasText, ButtonText, ...) stay allowed.
const COLOUR_LITERAL = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const NAMED_COLOURS = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood " +
    "cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray " +
    "darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue " +
    "firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew " +
    "hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray " +
    "lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue " +
    "mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred " +
    "midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid " +
    "palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple " +
    "rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue " +
    "slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white " +
    "whitesmoke yellow yellowgreen"
  ).split(" "),
);

// A declaration value without its strings, url() contents and variable names, so
// content: "#123", url(#fade) and var(--rt-ink-red) are not read as colours.
const colourText = (value) =>
  value
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, " ")
    .replace(/url\([^)]*\)/gi, " ")
    .replace(/--[\w-]+/g, " ");

function colourLiteral(value) {
  const text = colourText(value);
  if (COLOUR_LITERAL.test(text)) return true;
  return (text.match(/[a-z]+/gi) || []).some((word) => NAMED_COLOURS.has(word.toLowerCase()));
}

// Size budget for dist/react/styles.css (owner's decision, 2026-12-22, #337: room for the components still to come): gzip is the gate, as
// that is what users download; the raw cap is a loose backstop. The file is minified at build.
export const CSS_MAX_GZIP_BYTES = 28 * 1024;
export const CSS_MAX_BYTES = 240 * 1024;

const DIRECTIVE_LINE = /^\s*["']use client["'];?\s*$/;
const HOOK_IMPORT = /import\s*\{[^}]*\buse[A-Z]\w*[^}]*\}\s*from\s*["']react["']|\bReact\.use[A-Z]\w*\s*\(/;
const CLIENT_ONLY_IMPORT = /from\s*["'](radix-ui|cmdk)(\/[^"']*)?["']/;
const CSS_IMPORT = /(?:import|from)\s*["'][^"']+\.css["']|import\(\s*["'][^"']+\.css["']\s*\)/;

function jsFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...jsFiles(p));
    else if (e.name.endsWith(".js")) out.push(p);
  }
  return out;
}

// Lines before the first real statement: comments and blank lines are skipped.
function leadingDirectives(code) {
  const lines = code.replace(/\/\*[\s\S]*?\*\//g, "").split(/\r?\n/);
  const found = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith("//")) continue;
    if (DIRECTIVE_LINE.test(t)) found.push(t);
    else break;
  }
  return found.length;
}

/** The second ink of an out-of-register title (DESIGN.md 2.5): an aria-hidden copy behind the words. */
const isGhost = (selector) => postcss.list.comma(selector).every((s) => /\.rt-title__ghost(\[[^\]]*\])*$/.test(s));

export function checkBuiltCss(css, bannedTextVars = textBannedVars()) {
  const errors = [];
  postcss.parse(css).walkDecls((d) => {
    if (colourLiteral(d.value)) errors.push(`styles.css: colour literal in ${d.prop}: ${d.value} (use a --rt-* variable)`);
    if (d.prop.toLowerCase() === "color" && !isGhost(d.parent.selector ?? "")) {
      for (const [, name] of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (bannedTextVars.has(name)) errors.push(`styles.css: ${name} is pink or red and never carries text (color: ${d.value})`);
      }
    }
  });
  const body = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const banned = [
    [/filter\s*:[^;]*blur\(/, "filter: blur()"],
    [/(linear|conic)-gradient\(/, "linear or conic gradient"],
    [/letter-spacing\s*:/, "letter-spacing"],
    [/text-transform\s*:\s*uppercase/, "text-transform: uppercase"],
    [ABOVE_FLOOR, "a CSS feature above the browser floor (README, Browser support)"],
    [/outline\s*:\s*(none|0)\s*[;}]/, "outline: none without a replacement"],
  ];
  for (const [re, what] of banned) if (re.test(body)) errors.push(`styles.css: banned pattern: ${what}`);
  // A shadow layer's third length is its blur radius; riso shadows are hard offsets, so it must be 0.
  for (const [, value] of body.matchAll(/box-shadow\s*:([^;}]*)/g)) {
    for (const layer of value.replace(/\b[\w-]+\([^()]*\)/g, " ").replace(/#[\da-f]+/gi, " ").split(",")) {
      const lengths = layer.match(/-?(?:\d*\.)?\d+(?:px|r?em)?\b/g) || [];
      if (lengths.length >= 3 && Number.parseFloat(lengths[2]) !== 0) errors.push(`styles.css: banned pattern: box-shadow with a blur radius (${layer.trim()})`);
    }
  }
  for (const [, x1, y1, x2, y2] of body.matchAll(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/g)) {
    if ([y1, y2].some((y) => Number(y) < 0 || Number(y) > 1)) errors.push(`styles.css: cubic-bezier(${x1}, ${y1}, ${x2}, ${y2}) overshoots`);
  }
  // Motion pairing, per source file section ("/* path */" headers written by build-react-css.mjs).
  const sections = css.split(/^\/\* ([\w./-]+\.css) \*\/$/m);
  for (let i = 1; i < sections.length; i += 2) {
    const [name, text] = [sections[i], sections[i + 1]];
    if (/\b(animation|transition)(-[\w-]+)?\s*:/.test(text.replace(/animation\s*:\s*none/g, "").replace(/transition\s*:\s*none/g, ""))) {
      // Either form: a reduce block that stops the motion, or a no-preference block that holds it.
      if (!/prefers-reduced-motion\s*:\s*(reduce|no-preference)/.test(text)) errors.push(`${name}: animates without a prefers-reduced-motion block`);
      if (!/\[data-reduce-motion="true"\]/.test(text)) errors.push(`${name}: animates without a [data-reduce-motion="true"] rule`);
    }
  }
  return errors;
}

export function checkReactDist({ srcDir, distDir, cssMaxBytes = CSS_MAX_BYTES, cssMaxGzipBytes = CSS_MAX_GZIP_BYTES }) {
  const errors = [];
  const sources = new Map(sourceFiles(srcDir).map((f) => [moduleId(srcDir, f), readFileSync(f, "utf8")]));

  for (const [id, code] of sources) {
    if (isClientSource(code)) continue;
    if (HOOK_IMPORT.test(code)) errors.push(`src ${id}: server-safe file (no "use client") uses a React hook`);
    if (CLIENT_ONLY_IMPORT.test(code)) errors.push(`src ${id}: server-safe file (no "use client") imports radix-ui or cmdk`);
  }

  if (!existsSync(distDir)) return [...errors, `${distDir} does not exist: run the build first`];
  for (const file of jsFiles(distDir)) {
    const id = relative(distDir, file).replace(/\\/g, "/").replace(/\.js$/, "");
    const code = readFileSync(file, "utf8");
    const count = leadingDirectives(code);
    const src = sources.get(id);
    const wantClient = src !== undefined && isClientSource(src);
    if (wantClient && count !== 1) errors.push(`dist ${id}.js: client chunk has ${count} leading "use client" directives, expected 1`);
    if (!wantClient && count !== 0) errors.push(`dist ${id}.js: server-safe chunk starts with "use client"`);
    if (CSS_IMPORT.test(code)) errors.push(`dist ${id}.js: imports CSS; components must not import styles`);
  }

  const cssFile = join(distDir, "styles.css");
  if (!existsSync(cssFile)) errors.push("dist styles.css is missing");
  else {
    const size = statSync(cssFile).size;
    if (size > cssMaxBytes) errors.push(`dist styles.css is ${size} bytes, over the ${cssMaxBytes} byte cap`);
    const css = readFileSync(cssFile, "utf8");
    const gzip = gzipSync(css).length;
    if (gzip > cssMaxGzipBytes) errors.push(`dist styles.css is ${gzip} bytes gzipped, over the ${cssMaxGzipBytes} byte gzip cap`);
    errors.push(...checkBuiltCss(css));
  }
  return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const errors = checkReactDist({ srcDir: join(root, "src/react"), distDir: join(root, "dist/react") });
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log("check-react-dist: ok");
}
