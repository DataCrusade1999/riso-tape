// Minimal static server for the built Storybook and site (no dependency): node serve.mjs <dir> <port> [vercel.json]
// With a vercel.json it sends the headers that file sets, as Vercel does.
import { createReadStream, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const [dir = "storybook-static", port = "6007", config] = process.argv.slice(2);
const root = resolve(dir);
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2",
  ".ico": "image/x-icon", ".map": "application/json",
};

const rules = config ? JSON.parse(readFileSync(config, "utf8")).headers.map((rule) => ({ ...rule, at: new RegExp(`^${rule.source}$`) })) : [];

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  let file = join(root, normalize(path));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  try {
    if (statSync(file).isDirectory()) file = join(file, "index.html");
    statSync(file);
  } catch {
    return res.writeHead(404).end();
  }
  for (const { at, headers } of rules) if (at.test(path)) for (const { key, value } of headers) res.setHeader(key, value);
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
}).listen(Number(port), "127.0.0.1", () => console.log(`Serving ${root} on http://127.0.0.1:${port}`));
