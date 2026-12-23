import type { Look } from "./link";

/** What the editor tells the sandbox. */
export type ToSandbox = { type: "run"; code: string; look: Look } | { type: "look"; look: Look };

/** What the sandbox answers. The code inside it can send anything, so the editor checks the shape. */
/** Lines the console keeps from one run. The sandbox stops there too, so a log in each frame of a 3D scene costs nothing. */
export const MOST_LOGS = 200;

export type Logged = { level: "log" | "warn" | "error"; text: string };
export type FromSandbox = ({ type: "log" } & Logged) | { type: "ready" } | { type: "ok" } | { type: "error"; message: string; line?: number };

export function readMessage(data: unknown): FromSandbox | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, message, line, level, text } = data as Record<string, unknown>;
  if (type === "ready" || type === "ok") return { type };
  if (type === "log") return typeof text === "string" && (level === "log" || level === "warn" || level === "error") ? { type, level, text: text.slice(0, 2001) } : null;
  if (type !== "error" || typeof message !== "string") return null;
  return { type, message: message.slice(0, 500), line: Number.isInteger(line) ? (line as number) : undefined };
}
