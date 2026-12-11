"use client";
import { Slot } from "radix-ui";
import { cloneElement, type ComponentProps, isValidElement, type JSX, type ReactElement } from "react";
import { cx } from "../internal/cx";

export interface LinkProps extends ComponentProps<"a"> {
  /** Leaves the site: adds the 16px external glyph and rel="noopener noreferrer". With target="_blank" it also says "(opens in a new tab)" to assistive tech. */
  external?: boolean;
  /** Navigation link: 6px underline offset. Mark the current page with aria-current="page". */
  nav?: boolean;
  /** Inside prose: drops the 44px standalone target height (the WCAG inline exception). */
  inline?: boolean;
  /** Render the child (a router link such as Next's Link) with this look, via Radix Slot. */
  asChild?: boolean;
  /** Text for "(opens in a new tab)". Default "(opens in a new tab)". */
  newTabLabel?: string;
}

/**
 * Link (DESIGN.md 3.3, plan 3.3): deep blue with a 3px underline at 4px offset; hover turns
 * the ink navy and the underline pink. No visited colour and no disabled state (remove a
 * link that goes nowhere). Client component (Radix Slot for asChild).
 */
export function Link({
  external = false,
  nav = false,
  inline = false,
  asChild = false,
  newTabLabel = "(opens in a new tab)",
  className,
  children,
  rel,
  ...rest
}: LinkProps): JSX.Element {
  // With asChild the child renders the anchor, so its own target and rel count too.
  const child = asChild && isValidElement(children) ? (children as ReactElement<ComponentProps<"a">>) : null;
  const newTab = (child?.props.target ?? rest.target) === "_blank";
  const shared = {
    ...rest,
    className: cx("rt-link", className),
    "data-nav": nav ? "" : undefined,
    "data-inline": inline ? "" : undefined,
    rel: external ? cx(rel, "noopener", "noreferrer") : rel,
  };
  const cues = (
    <>
      {external ? (
        <svg className="rt-link__external" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M9 2h5v5M14 2 7 9M12 10v4H2V4h4" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      ) : null}
      {external && newTab ? <span className="rt-visually-hidden"> {newTabLabel}</span> : null}
    </>
  );
  // With asChild, Slottable puts the cues inside the child after its own content, so a router
  // link keeps the external glyph and the new-tab text.
  if (asChild) {
    return (
      <Slot.Root {...shared}>
        <Slot.Slottable>
          {child && external ? cloneElement(child, { rel: cx(child.props.rel, rel, "noopener", "noreferrer") }) : children}
        </Slot.Slottable>
        {cues}
      </Slot.Root>
    );
  }
  return (
    <a {...shared}>
      {children}
      {cues}
    </a>
  );
}
