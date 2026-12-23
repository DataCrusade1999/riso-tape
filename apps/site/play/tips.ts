import { greenHue, reachesPink } from "../../../scripts/design-rules.mjs";
import type { SiteTheme } from "../lib/themes";
import type { Kit } from "./kit.mjs";

/** A design rule the code goes against, where it does, and what to do. The code still runs. */
export interface Tip {
  from: number;
  to: number;
  line: number;
  /** May hold `code`. */
  text: string;
}

const LONGEST = 50; // tips shown

const QUOTED = `"[^"\\n]*"|'[^'\\n]*'|\`[^\`]*\``;
/** `name: value`, in a style object or in CSS. */
const style = (names: string) => new RegExp(`(?<![\\w-])(?:${names})\\s*:\\s*(${QUOTED}|[^,;}\\n"'\`]+)`, "g");
const TEXT_COLOUR = style("color|WebkitTextFillColor|-webkit-text-fill-color|caretColor|caret-color");
const SHADOW = style("boxShadow|box-shadow|textShadow|text-shadow");
const FONT_SIZE = style("fontSize|font-size");
const GREEN_WORD = /(["'`])\s*((?:dark|light|lime|sea|forest|spring|lawn|mediumsea|darksea|yellow)?green|lime)\s*\1/gi;
const PINK_HEX = /#(?:ff48b0|ff8fcc)\b/i;
/** The faces that are for big type only (DESIGN.md 2.6): all but the text, code and readout faces. */
const DISPLAY_FACE = /--rt-(?:display-font|font-family-(?!(?:text|mono|data)\b)[\w-]+)/;
const DISPLAY_FLOOR = 40;

/** Blanks comments, so every place stays where it was. */
const quiet = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*/gm, (comment) => comment.replace(/[^\n]/g, " "));

/** The known name that starts most like a wrong one. */
function nearest(name: string, names: string[]) {
  const same = (other: string) => {
    let i = 0;
    while (i < name.length && name[i] === other[i]) i++;
    return i;
  };
  return names.reduce((best, other) => (same(other) > same(best) || (same(other) === same(best) && Math.abs(other.length - name.length) < Math.abs(best.length - name.length)) ? other : best));
}

/** Pixels, when a font size says so plainly: 24, "24px", "1.5rem". */
function pixels(value: string): number | null {
  const [, size, unit] = /^["'`]?\s*(\d*\.?\d+)\s*(px|rem|em)?\s*["'`]?$/.exec(value.trim()) ?? [];
  return size === undefined ? null : Number(size) * (unit === "rem" || unit === "em" ? 16 : 1);
}

/** A shadow's blur is its third length. Colours and var() are taken out first. */
const blurred = (shadow: string) =>
  shadow
    .replace(/["'`]/g, "")
    .replace(/#[\da-f]+|[\w-]+\([^()]*(?:\([^()]*\)[^()]*)*\)/gi, "")
    .split(",")
    .some((layer) => Number.parseFloat(layer.match(/-?\d*\.?\d+(?:px|rem|em)?/g)?.[2] ?? "0") > 0);

/** The package's design rules on the reader's code (DESIGN.md 1, 2.1, 2.6 and 11). */
export function findTips(source: string, { variables }: Pick<Kit, "variables">, theme: SiteTheme): Tip[] {
  const code = quiet(source);
  const values = new Map(Object.entries(variables));
  const names = Object.keys(variables);
  const tips: Tip[] = [];
  const add = (from: number, length: number, text: string) => tips.push({ from, to: from + length, line: code.slice(0, from).split("\n").length, text });

  for (const match of code.matchAll(/var\(\s*(--rt-[\w-]+)\s*[,)]/g)) {
    const name = match[1]!;
    if (variables[name] || name === "--rt-display-font" || new RegExp(`${name}["'\\]]*\\s*:`).test(code)) continue;
    add(match.index + match[0].indexOf(name), name.length, `The package has no \`${name}\`. Did you mean \`${nearest(name, names)}\`?`);
  }
  for (const match of code.matchAll(TEXT_COLOUR)) {
    const value = match[1]!;
    if (reachesPink(value, [values]) || PINK_HEX.test(value)) add(match.index + match[0].length - value.length, value.trimEnd().length, "Pink never carries text: it is too faint to read on paper. Use `--rt-color-text-primary`, and keep pink for a fill, a shadow or an underline.");
  }
  if (theme === "overprint") {
    const text = "Overprint has no green. For “all is well”, use a `StatusBadge`: a solid chip with a word.";
    for (const match of code.matchAll(/(?<=["'`:\s,(])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b/gi)) if (greenHue(match[0]) !== null) add(match.index, match[0].length, text);
    for (const match of code.matchAll(GREEN_WORD)) add(match.index, match[0].length, text);
  }
  // A display face and its size, in the same braces.
  for (const block of code.matchAll(/\{[^{}]*\}/g)) {
    if (!DISPLAY_FACE.test(block[0])) continue;
    for (const match of block[0].matchAll(FONT_SIZE)) {
      const size = pixels(match[1]!);
      if (size !== null && size < DISPLAY_FLOOR) add(block.index + match.index, match[0].trimEnd().length, "A display face starts at 40px: smaller, it is hard to read. Make it bigger, or leave the text face on.");
    }
  }
  for (const match of code.matchAll(/(?<![\w-])blur\(/g)) add(match.index, match[0].length - 1, "Nothing is blurred: the look is flat ink. Use a hard shadow, `4px 4px 0`.");
  for (const match of code.matchAll(SHADOW)) if (blurred(match[1]!)) add(match.index, match[0].trimEnd().length, "Shadows are hard, never blurred. Make the third length 0: `4px 4px 0`.");
  for (const match of code.matchAll(/(?<![\w-])(?:linear|conic)-gradient\(/g)) add(match.index, match[0].length - 1, "Colours don't fade into each other. Use a flat colour, or a ground: `data-rt-ground`.");

  return tips.sort((a, b) => a.from - b.from).slice(0, LONGEST);
}
