import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isOlder, MAX_CODE, readLink, writeLink } from "./link";

describe("a code link", () => {
  it("gives back the code, the theme and the scheme", async () => {
    const state = { code: 'export default () => <p>नमस्ते "&#" 🎛</p>;\n', theme: "bands" as const, dark: true, version: "0.5.0" };
    const hash = await writeLink(state);
    expect(hash).toMatch(/^#[\w&=.-]+$/);
    expect(await readLink(hash)).toEqual(state);
  });

  it.each(["", "#", "#main", "#code=", "#code=!!!", "#code=abcd", "#theme=bands"])("reads %j as no link", async (hash) => {
    expect(await readLink(hash)).toBeNull();
  });

  it("falls back to Overprint for a theme it does not know", async () => {
    const hash = (await writeLink({ code: "x", theme: "gazette", dark: false })).replace("gazette", "nope");
    expect(await readLink(hash)).toEqual({ code: "x", theme: "overprint", dark: false });
  });

  it("takes nothing but a version for a version", async () => {
    const hash = await writeLink({ code: "x", theme: "overprint", dark: false, version: "0.5.0" });
    expect((await readLink(hash.replace("0.5.0", "<b>1</b>")))?.version).toBeUndefined();
    expect((await readLink(hash.replace("&v=0.5.0", "")))?.version).toBeUndefined();
  });

  it("orders versions by number", () => {
    expect([isOlder("0.5.0", "0.10.0"), isOlder("0.5.0", "0.5.1"), isOlder("0.5.0", "0.5.0"), isOlder("1.0.0", "0.9.9")]).toEqual([true, true, false, false]);
  });

  // A few kB of address can hold gigabytes of zeroes.
  it("refuses code that unpacks to more than the limit", async () => {
    const hash = await writeLink({ code: "a".repeat(MAX_CODE + 1), theme: "overprint", dark: false });
    expect(hash.length).toBeLessThan(2000);
    expect(await readLink(hash)).toBeNull();
  });
});

// Anyone can write the address, so it is fuzzed. Scorecard's Fuzzing check looks for fast-check in the repository's main languages, and TypeScript is always one.
describe("any code link", () => {
  const theme = fc.constantFrom("overprint" as const, "bands" as const, "gazette" as const);
  const base64url = fc.constantFrom(..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_");

  // Decoding drops a byte order mark at the start, which no code needs.
  const written = fc.string({ unit: "binary", minLength: 1 }).filter((code) => !code.startsWith("\uFEFF"));

  it("gives back whatever was written", async () => {
    await fc.assert(
      fc.property(written, theme, fc.boolean(), async (code, theme, dark) => {
        expect(await readLink(await writeLink({ code, theme, dark }))).toEqual({ code, theme, dark });
      }),
    );
  });

  it("reads damaged and made-up links as no link, or as code and a known look", async () => {
    const text = fc.oneof(fc.string({ unit: "binary" }), fc.string({ unit: base64url }));
    await fc.assert(
      fc.property(text, text, text, async (code, theme, version) => {
        const shared = await readLink(`#theme=${theme}&v=${version}&code=${code}`);
        if (!shared) return;
        expect(typeof shared.code).toBe("string");
        expect(shared.code.length).toBeLessThanOrEqual(MAX_CODE);
        expect(["overprint", "bands", "gazette"]).toContain(shared.theme);
        expect(shared.version ?? "0.0.0").toMatch(/^\d+\.\d+\.\d+$/);
      }),
    );
  });

  it("survives a real link with characters changed", async () => {
    const real = await writeLink({ code: "export default () => <p>Hello</p>;\n".repeat(20), theme: "bands", dark: true });
    const start = real.indexOf("code=") + 5;
    await fc.assert(
      fc.property(fc.integer({ min: start, max: real.length - 1 }), fc.string({ unit: base64url, maxLength: 4 }), async (at, put) => {
        const shared = await readLink(real.slice(0, at) + put + real.slice(at + 1));
        if (shared) expect(typeof shared.code).toBe("string");
      }),
    );
  });
});
