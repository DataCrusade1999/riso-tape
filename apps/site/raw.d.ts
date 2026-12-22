// A file's own text (next.config.mjs has the Turbopack rule; Vite, and so Vitest, does this itself).
declare module "*?raw" {
  const source: string;
  export default source;
}
