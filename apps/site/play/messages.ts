import type { Look } from "./link";

/** What the editor tells the sandbox. */
export type ToSandbox = { type: "run"; code: string; look: Look } | { type: "look"; look: Look };

/** What the sandbox answers. The code inside it can send anything, so the editor checks the shape. */
export type FromSandbox = { type: "ready" } | { type: "ok" } | { type: "error"; message: string; line?: number };

export function readMessage(data: unknown): FromSandbox | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, message, line } = data as Record<string, unknown>;
  if (type === "ready" || type === "ok") return { type };
  if (type !== "error" || typeof message !== "string") return null;
  return { type, message: message.slice(0, 500), line: Number.isInteger(line) ? (line as number) : undefined };
}
