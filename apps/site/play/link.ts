import type { SiteTheme } from "../lib/theme-layout";

export interface Look {
  theme: SiteTheme;
  dark: boolean;
}
export interface Shared extends Look {
  code: string;
}

/** The longest code a link may unpack to, in bytes. */
export const MAX_CODE = 100_000;

const THEMES: SiteTheme[] = ["overprint", "bands", "gazette"];

/** The code, packed into the part of an address that never leaves the browser. */
export async function writeLink({ code, theme, dark }: Shared): Promise<string> {
  const packed = new Uint8Array(await new Response(new Blob([code]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  const text = btoa(Array.from(packed, (byte) => String.fromCharCode(byte)).join(""));
  return `#theme=${theme}${dark ? "&dark=1" : ""}&code=${text.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")}`;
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
    return { code: code + decoder.decode(), theme: THEMES.find((t) => t === fields.get("theme")) ?? "overprint", dark: fields.get("dark") === "1" };
  } catch {
    return null;
  }
}
