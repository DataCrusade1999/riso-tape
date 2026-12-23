import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { metadata as bands } from "../app/(bands)/bands/layout";
import { metadata as gazette } from "../app/(gazette)/gazette/layout";
import { metadata as overprint } from "../app/(overprint)/layout";
import { metadata as notFound } from "../app/global-not-found";

// CI runs these tests without installing the site's own packages.
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => null }));

const icon = (m: { icons: { icon: { url: string } } }) => m.icons.icon.url;

describe("favicons", () => {
  it.each([
    ["overprint", overprint],
    ["bands", bands],
    ["gazette", gazette],
    ["not found (overprint)", notFound],
  ])("%s layout names its theme's icon", (name, m) => {
    expect(icon(m)).toBe(`/favicon-${name.startsWith("not found") ? "overprint" : name}.svg`);
  });

  it.each(["overprint", "bands", "gazette"])("public/favicon-%s.svg exists and is an svg", (t) => {
    const path = new URL(`../public/favicon-${t}.svg`, import.meta.url);
    expect(existsSync(path)).toBe(true);
    expect(readFileSync(path, "utf8")).toContain("<svg");
  });
});
