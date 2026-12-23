// Self-hosted faces (STATUS 6a, #105): one CSS file per face under dist/css/fonts/, with the
// woff2 files in dist/fonts/. The files come from the Fontsource packages (OFL-1.1); each face
// keeps its Latin and Latin Extended subsets only, uses font-display: swap, and is renamed to
// the family name the tokens use, so `font-family: var(--rt-font-family-text)` just works.
// A page imports Bricolage Grotesque plus its one display face, never the whole set.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const SUBSETS = /-(latin|latin-ext)-[\w-]+\.woff2$/;

// slug: [package, CSS file in it, family name in the tokens]. Variable files carry the axes the
// tokens use (DESIGN.md 2.6); faces whose axes nothing uses ship their static 400 instance.
export const FACES = {
  "bricolage-grotesque": ["@fontsource-variable/bricolage-grotesque", "standard.css", "Bricolage Grotesque"], // opsz, wdth, wght
  sixtyfour: ["@fontsource-variable/sixtyfour", "full.css", "Sixtyfour"], // BLED, SCAN
  "grenze-gotisch": ["@fontsource-variable/grenze-gotisch", "wght.css", "Grenze Gotisch"],
  "climate-crisis": ["@fontsource-variable/climate-crisis", "full.css", "Climate Crisis"], // YEAR
  "tilt-warp": ["@fontsource-variable/tilt-warp", "full.css", "Tilt Warp"], // XROT, YROT
  "tilt-prism": ["@fontsource/tilt-prism", "index.css", "Tilt Prism"],
  danfo: ["@fontsource/danfo", "index.css", "Danfo"],
  kablammo: ["@fontsource/kablammo", "index.css", "Kablammo"],
  "jacquard-24": ["@fontsource/jacquard-24", "index.css", "Jacquard 24"],
  "rubik-wet-paint": ["@fontsource/rubik-wet-paint", "index.css", "Rubik Wet Paint"],
  "rubik-distressed": ["@fontsource/rubik-distressed", "index.css", "Rubik Distressed"],
  shrikhand: ["@fontsource/shrikhand", "index.css", "Shrikhand"],
  "bungee-shade": ["@fontsource/bungee-shade", "index.css", "Bungee Shade"],
};

// The Indian scripts (DESIGN.md 14.4, #263). slug: [package, CSS file, family, Fontsource subset,
// languages]. Only the script's own subset ships, so Latin and digits stay Bricolage. An Anek face
// has two files: weights alone, and "-wdth" with the width axis for condensed headings, which is
// about three times larger.
const ANEK = {
  devanagari: ["Devanagari", "devanagari", ["hi", "mr", "ne", "sa", "kok", "mai", "brx", "doi"]],
  bangla: ["Bangla", "bengali", ["bn", "as"]],
  tamil: ["Tamil", "tamil", ["ta"]],
  telugu: ["Telugu", "telugu", ["te"]],
  gujarati: ["Gujarati", "gujarati", ["gu"]],
  gurmukhi: ["Gurmukhi", "gurmukhi", ["pa"]],
  kannada: ["Kannada", "kannada", ["kn"]],
  malayalam: ["Malayalam", "malayalam", ["ml"]],
  odia: ["Odia", "oriya", ["or"]],
};
export const SCRIPTS = Object.fromEntries([
  ...Object.entries(ANEK).flatMap(([script, [name, subset, langs]]) => {
    const pkg = `@fontsource-variable/anek-${script}`;
    return [
      [`anek-${script}`, [pkg, "wght.css", `Anek ${name}`, subset, langs]],
      [`anek-${script}-wdth`, [pkg, "standard.css", `Anek ${name}`, subset, langs]],
    ];
  }),
  ["noto-nastaliq-urdu", ["@fontsource-variable/noto-nastaliq-urdu", "wght.css", "Noto Nastaliq Urdu", "arabic", ["ur", "ks"]]],
  ["noto-sans-ol-chiki", ["@fontsource-variable/noto-sans-ol-chiki", "wght.css", "Noto Sans Ol Chiki", "ol-chiki", ["sat"]]],
]);

// Some marks (the danda) belong to several scripts. On a page in one of its languages a face comes
// before the other scripts', so that page never fetches a second face for them.
const TEXT = JSON.parse(readFileSync(new URL("../../../tokens/tokens.json", import.meta.url), "utf8")).font.family.text.$value;
// :lang() with a list is newer than the browser floor.
const rootIn = (langs) => (langs.length > 1 ? `:root:is(${langs.map((l) => `:lang(${l})`).join(", ")})` : `:root:lang(${langs[0]})`);
const stackFor = (family) =>
  [TEXT[0], family, ...TEXT.slice(1).filter((f) => f !== family)].map((f) => (f.includes(" ") ? `"${f}"` : f)).join(", ");

export function buildFonts() {
  rmSync(join(DIST, "fonts"), { recursive: true, force: true });
  rmSync(join(DIST, "css", "fonts"), { recursive: true, force: true });
  mkdirSync(join(DIST, "fonts"), { recursive: true });
  mkdirSync(join(DIST, "css", "fonts"), { recursive: true });
  const licences = [];
  for (const [slug, [pkg, cssFile, family, script, langs]] of Object.entries({ ...FACES, ...SCRIPTS })) {
    const root = dirname(require.resolve(`${pkg}/package.json`));
    const { version, license } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const blocks = readFileSync(join(root, cssFile), "utf8").match(/\/\*[^*]*\*\/\s*@font-face\s*\{[^}]*\}/g) ?? [];
    const subsets = script ? new RegExp(`-${script}-(standard|wght)-[\\w-]+\\.woff2$`) : SUBSETS;
    const kept = blocks.filter((b) => subsets.test(b.match(/url\(\.\/files\/([^)]+)\)/)?.[1] ?? ""));
    if (kept.length === 0) throw new Error(`${pkg}/${cssFile}: no ${script ?? "Latin"} @font-face blocks`);
    const rules = kept.map((block) => {
      const file = block.match(/url\(\.\/files\/([^)]+)\)/)[1];
      copyFileSync(join(root, "files", file), join(DIST, "fonts", file));
      return block
        .replace(/font-family:\s*'[^']+'/, `font-family: "${family}"`)
        .replace(/font-display:\s*\w+/, "font-display: swap")
        .replace(/url\(\.\/files\//, "url(../../fonts/")
        // The static packages name a .woff as well. It isn't shipped, and a bundler stops at a file that isn't there.
        .replace(/,\s*url\(\.\/files\/[^)]+\.woff\) format\('woff'\)/, "");
    });
    if (langs) rules.push(`${rootIn(langs)} {\n  --rt-font-family-text: ${stackFor(family)};\n}`);
    copyFileSync(join(root, "LICENSE"), join(DIST, "fonts", `${slug}.LICENSE.txt`));
    licences.push(`${family}: ${pkg}@${version}, ${license}`);
    writeFileSync(
      join(DIST, "css", "fonts", `${slug}.css`),
      `/* ${family}, self-hosted from ${pkg}@${version} (${license}, licence in fonts/${slug}.LICENSE.txt). Generated by scripts/build-fonts.mjs. */\n${rules.join("\n\n")}\n`,
    );
  }
  writeFileSync(join(DIST, "fonts", "README.txt"), `Fonts shipped with riso-tape, each under the SIL Open Font License 1.1 (see the .LICENSE.txt files):\n${licences.join("\n")}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) buildFonts();
