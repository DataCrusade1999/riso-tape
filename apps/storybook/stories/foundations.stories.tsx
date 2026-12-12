// Foundations pages (#107): every value is read from the built package (`./tokens`, resolved)
// and from the contrast gate's own pairs file, so nothing here can drift from the tokens.
import { tokens } from "@datacrusade1999/riso-tape/tokens";
import type { CSSProperties, JSX, ReactNode } from "react";
import pairs from "../../../packages/core/contrast-pairs.json";
import preview from "../.storybook/preview";

const SPEC = "https://github.com/DataCrusade1999/riso-tape/blob/dev/DESIGN.md";
const cell: CSSProperties = { padding: "var(--rt-space-8) var(--rt-space-12)", borderBlockEnd: "2px solid var(--rt-color-border-rule)", textAlign: "start", verticalAlign: "middle" };
const code: CSSProperties = { fontFamily: "var(--rt-font-family-mono)", fontSize: 15 };

type Leaf = string | number | readonly unknown[] | Record<string, unknown>;

/** Flatten a token group to [path, value] rows; objects with a `color` or `fontSize` are leaves. */
function flatten(group: Record<string, unknown>, prefix: string[] = []): [string, Leaf][] {
  return Object.entries(group).flatMap(([k, v]) => {
    const path = [...prefix, k];
    if (v && typeof v === "object" && !Array.isArray(v) && !("color" in v) && !("fontSize" in v)) return flatten(v as Record<string, unknown>, path);
    return [[path.join("-"), v as Leaf]];
  });
}

const show = (v: unknown): string => (Array.isArray(v) ? v.map(show).join(", ") : v && typeof v === "object" ? Object.values(v).join(" ") : String(v));

// section is the DESIGN.md heading's GitHub anchor; its leading digits name the section.
const label = (section: string) => {
  const n = section.split("-")[0];
  return n.length > 1 && n !== "13" ? `${n[0]}.${n.slice(1)}` : n;
};

function Page({ title, section, children }: { title: string; section: string; children: ReactNode }): JSX.Element {
  return (
    <div style={{ fontFamily: "var(--rt-font-family-text)", color: "var(--rt-color-text-primary)" }}>
      <h1 style={{ margin: "0 0 var(--rt-space-8)", font: "800 32px/1.2 var(--rt-font-family-text)" }}>{title}</h1>
      <p style={{ margin: "0 0 var(--rt-space-24)" }}>
        Read from the built tokens. Spec: <a href={`${SPEC}#${section}`}>DESIGN.md {label(section)}</a>
      </p>
      {children}
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }): JSX.Element {
  return (
    <table style={{ borderCollapse: "collapse", inlineSize: "100%", maxInlineSize: 1100 }}>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} style={cell}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j} style={cell}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const swatch = (bg: string) => <span aria-hidden="true" style={{ display: "inline-block", inlineSize: 48, blockSize: 28, background: bg, border: "2px solid var(--rt-color-border-strong)" }} />;

function Colour(): JSX.Element {
  const groups = ["ink", "paper", "band"] as const;
  return (
    <Page title="Colour" section="21-colour">
      {groups.map((g) => (
        <section key={g} aria-labelledby={`c-${g}`} style={{ marginBlockEnd: "var(--rt-space-32)" }}>
          <h2 id={`c-${g}`}>{g === "band" ? "Bands primitives" : `${g} primitives`}</h2>
          <Table head={["", "Variable", "Value"]} rows={Object.entries(tokens[g]).map(([k, v]) => [swatch(String(v)), <code style={code}>--rt-{g}-{k}</code>, <code style={code}>{String(v)}</code>])} />
        </section>
      ))}
      <section aria-labelledby="c-roles">
        <h2 id="c-roles">Roles by theme</h2>
        <p>Components read only these. Overprint is the default; Bands sets the same names under data-theme="bands".</p>
        <Table
          head={["Role", "Overprint", "Bands"]}
          rows={flatten(tokens.color.light).map(([path, v]) => {
            const bands = flatten(tokens.color.bands).find(([p]) => p === path)?.[1];
            return [<code style={code}>--rt-color-{path}</code>, <>{swatch(String(v))} <code style={code}>{String(v)}</code></>, bands ? <>{swatch(String(bands))} <code style={code}>{String(bands)}</code></> : "—"];
          })}
        />
      </section>
    </Page>
  );
}

function Contrast(): JSX.Element {
  return (
    <Page title="Contrast pairs" section="23-contrast-checked-wcag-2x-luminance-formula">
      <p>The pairs the contrast gate checks on every build. A pair with no minimum is banned: never set text in it. Bands pairs are in DESIGN.md 13.1.</p>
      <Table
        head={["Pair", "Theme", "Ratio", "Minimum", "Use"]}
        rows={pairs.map((p) => [p.id, p.theme, p.spec.toFixed(2), "min" in p && p.min ? `${p.min}:1` : "banned", p.use])}
      />
    </Page>
  );
}

function Type(): JSX.Element {
  return (
    <Page title="Type" section="26-type">
      {(["desktop", "mobile"] as const).map((size) => (
        <section key={size} aria-labelledby={`t-${size}`} style={{ marginBlockEnd: "var(--rt-space-32)" }}>
          <h2 id={`t-${size}`}>{size}</h2>
          <Table
            head={["Style", "Sample", "Size", "Weight", "Line height"]}
            rows={Object.entries(tokens.typography[size]).map(([k, t]) => [
              <code style={code}>{k}</code>,
              <span style={{ fontFamily: t.fontFamily.join(", "), fontSize: Math.min(parseInt(t.fontSize), 56), fontWeight: t.fontWeight, lineHeight: t.lineHeight }}>Riso tape</span>,
              t.fontSize,
              t.fontWeight,
              t.lineHeight,
            ])}
          />
        </section>
      ))}
      <h2>Faces</h2>
      <Table head={["Role", "Stack"]} rows={Object.entries(tokens.font.family).map(([k, v]) => [<code style={code}>--rt-font-family-{k}</code>, show(v)])} />
      <h2>Display faces, minimum size</h2>
      <Table head={["Face", "Minimum"]} rows={Object.entries(tokens["display-face"]).map(([k, v]) => [k, String(v)])} />
    </Page>
  );
}

function Scale({ title, section, group, prefix, draw }: { title: string; section: string; group: Record<string, unknown>; prefix: string; draw?: (v: string) => ReactNode }): JSX.Element {
  return (
    <Page title={title} section={section}>
      <Table head={draw ? ["Variable", "Value", ""] : ["Variable", "Value"]} rows={flatten(group).map(([k, v]) => [<code style={code}>--rt-{prefix ? `${prefix}-` : ""}{k}</code>, <code style={code}>{show(v)}</code>, ...(draw ? [draw(show(v))] : [])])} />
    </Page>
  );
}

function Shadows(): JSX.Element {
  return (
    <Page title="Shadows" section="28-hard-offset-shadows">
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--rt-space-40)" }}>
        {Object.keys(tokens.shadow).map((k) => (
          <div key={k} style={{ inlineSize: 180, padding: "var(--rt-space-16)", background: "var(--rt-color-surface-raised)", border: "3px solid var(--rt-color-border-strong)", boxShadow: `var(--rt-shadow-${k})` }}>
            <code style={code}>--rt-shadow-{k}</code>
          </div>
        ))}
      </div>
    </Page>
  );
}

const meta = preview.meta({ title: "Foundations/Tokens", parameters: { layout: "padded" } });

export const ColourPage = meta.story({ name: "Colour", render: () => <Colour /> });
export const ContrastPage = meta.story({ name: "Contrast", render: () => <Contrast /> });
export const TypePage = meta.story({ name: "Type", render: () => <Type /> });
export const SpacePage = meta.story({
  name: "Space",
  render: () => <Scale title="Space" section="27-spacing-layout-radii-borders" group={tokens.space} prefix="space" draw={(v) => <span aria-hidden="true" style={{ display: "block", inlineSize: v, blockSize: 16, background: "var(--rt-color-fill-primary)" }} />} />,
});
export const RadiusPage = meta.story({
  name: "Radius",
  render: () => <Scale title="Radius" section="27-spacing-layout-radii-borders" group={tokens.radius} prefix="radius" draw={(v) => <span aria-hidden="true" style={{ display: "block", inlineSize: 64, blockSize: 40, borderRadius: v, border: "3px solid var(--rt-color-border-strong)" }} />} />,
});
export const BordersPage = meta.story({ name: "Borders and focus", render: () => <Scale title="Borders and focus" section="27-spacing-layout-radii-borders" group={{ border: tokens.border, focus: tokens.focus }} prefix="" /> });
export const ShadowsPage = meta.story({ name: "Shadows", render: () => <Shadows /> });
export const MotionPage = meta.story({ name: "Motion", render: () => <Scale title="Motion" section="5-motion" group={tokens.motion} prefix="motion" /> });
export const LayersPage = meta.story({ name: "Z-layers", render: () => <Scale title="Z-layers" section="29-z-layers" group={tokens.z} prefix="z" /> });
export const BreakpointsPage = meta.story({ name: "Breakpoints and layout", render: () => <Scale title="Breakpoints and layout" section="210-layout-proposed-owner-direction-2026-12-07" group={{ breakpoint: tokens.breakpoint, layout: tokens.layout }} prefix="" /> });
export const GroundsPage = meta.story({
  name: "Grounds",
  render: () => (
    <Page title="Grounds" section="211-grounds-owner-direction-2026-12-08-boards-b9ac">
      <p>Put data-rt-ground="name" on a section (grounds.css). Cards on a ground carry data-rt-ground-label to keep paper. Bands grounds: DESIGN.md 13.2.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--rt-space-16)" }}>
        {Object.keys(tokens.ground).map((g) => (
          // Words sit on a paper label, as every ground's rules allow (screens and stripes
          // require it): the ground shows around it.
          <section key={g} data-rt-ground={g} aria-label={g} style={{ inlineSize: 220, padding: "var(--rt-space-24)" }}>
            <div data-rt-ground-label style={{ padding: "var(--rt-space-8) var(--rt-space-12)" }}>
              <strong>{g}</strong>
              <p style={{ margin: "var(--rt-space-4) 0 0" }}>
                Text and <a href="#grounds">a link</a>
              </p>
            </div>
          </section>
        ))}
      </div>
    </Page>
  ),
});
