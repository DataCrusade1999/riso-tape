import type { JSX } from "react";
import preview from "../.storybook/preview";

// The semantic colour roles components read (react-components.md 1.3), drawn from the built tokens.css.
const ROLES = [
  "surface-page", "surface-raised", "surface-sunk",
  "text-primary", "text-secondary", "text-disabled",
  "link-default", "link-hover", "link-underline-hover",
  "border-strong", "border-rule", "border-outline", "border-disabled", "border-row",
  "fill-primary", "fill-on-primary", "fill-secondary", "fill-on-secondary",
  "shadow-primary", "shadow-secondary", "shadow-confirm",
  "focus-ring", "selected-row", "selected-bar", "selected-text",
  "state-ok", "state-down", "state-danger", "state-info", "state-live", "state-on-down", "state-on-danger",
  "overprint",
];

function ColourRoles(): JSX.Element {
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "var(--rt-space-8)" }}>
      {ROLES.map((role) => (
        <li key={role} style={{ display: "flex", alignItems: "center", gap: "var(--rt-space-12)" }}>
          <span
            aria-hidden="true"
            style={{
              inlineSize: 48,
              blockSize: 32,
              background: `var(--rt-color-${role})`,
              border: "2px solid var(--rt-color-border-strong)",
            }}
          />
          <code style={{ fontSize: 16 }}>--rt-color-{role}</code>
        </li>
      ))}
    </ul>
  );
}

const meta = preview.meta({ title: "Tokens/Colour roles", component: ColourRoles });

export const Light = meta.story({});

/** The same roles under data-theme="dark" (DESIGN.md 2.2). */
export const Dark = meta.story({ globals: { theme: "dark" } });

/** The same roles under data-theme="bands" (DESIGN.md 13.1), on the Aurora ground. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" } });

/** The same roles under data-theme="gazette" (DESIGN.md 14.1), on the lilac page ground. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" } });

/** The same roles under data-theme="bands" data-scheme="dark" (DESIGN.md 13.6), on Aurora night. */
export const BandsDark = meta.story({ globals: { theme: "bands-dark", ground: "aurora" } });

/** The same roles under data-theme="gazette" data-scheme="dark" (DESIGN.md 14.10), on night lilac. */
export const GazetteDark = meta.story({ globals: { theme: "gazette-dark", ground: "gazette" } });
