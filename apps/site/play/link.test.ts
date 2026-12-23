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
