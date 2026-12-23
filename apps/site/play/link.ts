import type { SiteTheme } from "../lib/theme-layout";

export interface Look {
  theme: SiteTheme;
  dark: boolean;
}
export interface Shared extends Look {
  code: string;
  /** The riso-tape it was written with, "0.5.0". Older links have none. */
  version?: string;
}

/** The longest code a link may unpack to, in bytes. */
export const MAX_CODE = 100_000;

const THEMES: SiteTheme[] = ["overprint", "bands", "gazette"];

/** The code, packed into the part of an address that never leaves the browser. */
export async function writeLink({ code, theme, dark, version }: Shared): Promise<string> {
  const packed = new Uint8Array(await new Response(new Blob([code]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  const text = btoa(Array.from(packed, (byte) => String.fromCharCode(byte)).join(""));
  return `#theme=${theme}${dark ? "&dark=1" : ""}${version ? `&v=${version}` : ""}&code=${text.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")}`;
}

/** True when a version is older than another: "0.5.0" is older than "0.10.0". */
export function isOlder(version: string, than: string): boolean {
  const [a, b] = [version, than].map((v) => v.split(".").map(Number));
  const at = a!.findIndex((n, i) => n !== b![i]);
  return at !== -1 && a![at]! < b![at]!;
}

/** What a link holds, or null when it isn't one, is damaged or is too long. */
export async function readLink(hash: string): Promise<Shared | null> {
  const fields = new URLSearchParams(hash.replace(/^#/, ""));
  const text = fields.get("code");
  if (!text) return null;
  try {
    const packed = Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));
    const parts = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    const decoder = new TextDecoder();
    let code = "";
    let size = 0;
    for (let part = await parts.read(); !part.done; part = await parts.read()) {
      size += part.value.byteLength;
      if (size > MAX_CODE) {
        await parts.cancel();
        return null;
      }
      code += decoder.decode(part.value, { stream: true });
    }
    const version = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.exec(fields.get("v") ?? "")?.[0];
    return { code: code + decoder.decode(), version, theme: THEMES.find((t) => t === fields.get("theme")) ?? "overprint", dark: fields.get("dark") === "1" };
  } catch {
    return null;
  }
}
