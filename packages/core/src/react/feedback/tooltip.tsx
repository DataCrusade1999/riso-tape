"use client";
import { Tooltip as RadixTooltip } from "radix-ui";
import type { JSX, ReactElement, ReactNode } from "react";
import { useMedia } from "../internal/use-media";

export interface TooltipProps {
  content: ReactNode;
  /** The focusable element the tooltip describes. */
  children: ReactElement;
  side?: "top" | "right" | "bottom" | "left";
  /** Default 300. */
  delayMs?: number;
}

/** Wraps the app once (Radix Tooltip.Provider). */
export function TooltipProvider({ children, delayMs = 300 }: { children: ReactNode; delayMs?: number }): JSX.Element {
  return <RadixTooltip.Provider delayDuration={delayMs}>{children}</RadixTooltip.Provider>;
}

/**
 * Tooltip (plan 3.19) on Radix: paper, 2px navy border, 4px navy shadow, 16px 700 text, 240px
 * wide at most; opens on hover after 300ms and on focus, Esc closes. Never the only place for
 * information: on coarse pointers it renders the child alone, so the same value must also be on
 * the page. Needs a TooltipProvider above it. Client component.
 */
export function Tooltip({ content, children, side = "top", delayMs }: TooltipProps): JSX.Element {
  const coarse = useMedia("(pointer: coarse)");
  if (coarse) return children;
  return (
    <RadixTooltip.Root delayDuration={delayMs}>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content className="rt-tooltip" side={side} sideOffset={8} collisionPadding={8}>
          {content}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
