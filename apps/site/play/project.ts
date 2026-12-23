import { GROUND } from "../lib/themes";
import type { Look } from "./link";
import template from "./project/package.json";

const PKG = "@datacrusade1999/riso-tape";
const FOLDER = "riso-tape-example";

/** The stylesheets of lib/styles.ts, which the preview wears too (a test keeps them the same). */
export const STYLES = ["css/fonts/bricolage-grotesque.css", "css/fonts/grenze-gotisch.css", "css/fonts/sixtyfour.css", "css/tokens.css", "css/page.css", "css/grounds.css", "react/styles.css"];

/** A Vite project that shows the same code in the same look, on the riso-tape version the editor runs. */
export function projectFiles(code: string, { theme, dark }: Look, version: string | null): Record<string, string> {
  const { dependencies, devDependencies, ...about } = template;
  const { three, ...react } = dependencies;
  const { "@types/three": threeTypes, ...tools } = devDependencies;
  const solid = /["'](?:three|@datacrusade1999\/riso-tape\/three)["']/.test(code);
  const pkg = {
    ...about,
    dependencies: { [PKG]: version ?? "latest", ...react, ...(solid && { three }) },
    devDependencies: { ...tools, ...(solid && { "@types/three": threeTypes }) },
  };
  const tsconfig = {
    compilerOptions: { target: "ES2022", lib: ["ES2022", "DOM", "DOM.Iterable"], module: "ESNext", moduleResolution: "Bundler", jsx: "react-jsx", strict: true, noEmit: true, skipLibCheck: true, types: ["vite/client"] },
    include: ["src"],
  };
  const name = theme === "overprint" ? (dark ? "dark" : undefined) : theme;
  const html = `<html lang="en"${name ? ` data-theme="${name}"` : ""}${dark && theme !== "overprint" ? ' data-scheme="dark"' : ""}>`;
  const ground = GROUND[theme];
  return {
    "package.json": `${JSON.stringify(pkg, null, 2)}\n`,
    "index.html": `<!doctype html>
${html}
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>riso-tape example</title>
  </head>
  <body${ground ? ` data-rt-ground="${ground}"` : ""}>
    <div id="root" style="padding: 24px 16px"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    "src/main.tsx": `import { createRoot } from "react-dom/client";
${STYLES.map((file) => `import "${PKG}/${file}";`).join("\n")}
import Example from "./example";

createRoot(document.getElementById("root")!).render(<Example />);
`,
    "src/example.tsx": code,
    "vite.config.ts": 'import react from "@vitejs/plugin-react";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({ plugins: [react()] });\n',
    "tsconfig.json": `${JSON.stringify(tsconfig, null, 2)}\n`,
    ".gitignore": "node_modules\ndist\n",
    "README.md": "# riso-tape example\n\nMade in the riso-tape editor. Your code is in `src/example.tsx`.\n\n```\nnpm install\nnpm run dev\n```\n\nThe docs are at https://riso-tape.ashutosh-pandey.is-a.dev/docs/.\n",
  };
}

/**
 * False only when npm says it has no such version. The site is live before its release is: the version goes on
 * npm when the owner approves it, and a preview's may never.
 */
export async function onNpm(version: string): Promise<boolean> {
  try {
    return (await fetch(`https://registry.npmjs.org/${PKG}/${version}`)).status !== 404;
  } catch {
    return true;
  }
}

/** Zips the files here in the browser and hands them over as a download. */
export async function download(files: Record<string, string>) {
  const { strToU8, zipSync } = await import("fflate");
  const zip = zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [`${FOLDER}/${path}`, strToU8(text)])));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([zip as Uint8Array<ArrayBuffer>], { type: "application/zip" }));
  link.download = `${FOLDER}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
