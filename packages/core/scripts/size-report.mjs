// Size report for the built package (#113): raw and gzip bytes of each JS file under
// dist/react and dist/three, grouped by component folder, and the React stylesheet against
// its budget (CSS_MAX_GZIP_BYTES and CSS_MAX_BYTES, also enforced by check-react-dist). Prints a Markdown table;
// exits 1 when the stylesheet is over budget. Usage: node scripts/size-report.mjs [distDir]
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { CSS_MAX_BYTES, CSS_MAX_GZIP_BYTES } from "./check-react-dist.mjs";

function files(dir, ext) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? files(p, ext) : p.endsWith(ext) ? [p] : [];
  });
}

/** Rows of { group, raw, gzip } for every .js file, grouped by the folder under dist/react or dist/three. */
export function jsSizes(distDir) {
  const groups = new Map();
  for (const sub of ["react", "three"]) {
    const root = join(distDir, sub);
    for (const f of files(root, ".js")) {
      const rel = relative(root, f).split(/[\\/]/);
      const group = `${sub}/${rel.length > 1 ? rel[0] : rel[0].replace(/\.js$/, "")}`;
      const buf = readFileSync(f);
      const g = groups.get(group) ?? { group, raw: 0, gzip: 0 };
      g.raw += buf.length;
      g.gzip += gzipSync(buf).length;
      groups.set(group, g);
    }
  }
  return [...groups.values()].sort((a, b) => a.group.localeCompare(b.group));
}

export function sizeReport(distDir, cssMax = CSS_MAX_BYTES, cssMaxGzip = CSS_MAX_GZIP_BYTES) {
  const cssPath = join(distDir, "react", "styles.css");
  const css = existsSync(cssPath) ? statSync(cssPath).size : 0;
  const cssGzip = existsSync(cssPath) ? gzipSync(readFileSync(cssPath)).length : 0;
  const lines = ["| File | Raw | Gzip |", "|---|---:|---:|"];
  for (const r of jsSizes(distDir)) lines.push(`| ${r.group} | ${r.raw} | ${r.gzip} |`);
  lines.push(`| react/styles.css (budget ${cssMax} raw, ${cssMaxGzip} gzip) | ${css} | ${cssGzip} |`);
  return { markdown: `### Package size\n\n${lines.join("\n")}\n`, overBudget: css > cssMax || cssGzip > cssMaxGzip, css, cssGzip };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = process.argv[2] ?? fileURLToPath(new URL("../dist", import.meta.url));
  const { markdown, overBudget, css, cssGzip } = sizeReport(dist);
  console.log(markdown);
  if (overBudget) {
    console.error(`size-report: react/styles.css is ${css} bytes (${cssGzip} gzipped), over the budget (${CSS_MAX_BYTES} raw, ${CSS_MAX_GZIP_BYTES} gzip)`);
    process.exit(1);
  }
}
