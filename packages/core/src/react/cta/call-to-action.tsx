"use client";
import { Slot } from "radix-ui";
import type { ComponentProps, CSSProperties, JSX, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { BandStrip } from "../internal/band-strip";
import { cx } from "../internal/cx";
import { withoutActivation } from "../internal/without-activation";

/** Board B18 looks. "lift" is the picked default; the others are opt-in. */
export type CallToActionLook = "lift" | "nudge" | "sheen" | "slide" | "arrow" | "cycle" | "split";

/** Board B19 run: idle, then loading, then done or failed. */
export type CallToActionState = "idle" | "loading" | "done" | "failed";

interface CallToActionBase extends ComponentProps<"button"> {
  /**
   * Board B18 look. "lift" (default): lifts 2px on hover and presses into its shadow. "nudge":
   * three nudges after it appears, then still. "sheen": a light sheen crosses three times, and
   * again on hover. "slide": the bands slide in under the label on hover. "arrow": an arrow
   * after the label nudges on hover. "cycle": the shadow colours cycle while hovered. "split":
   * the label and an arrow tip in two parts. Every look is still under reduced motion.
   */
  look?: CallToActionLook;
  /** "primary" (default): the theme's primary fill, ultraviolet in Bands. "magenta": the magenta fill (Bands). */
  tone?: "primary" | "magenta";
  /** A short word on a gold sticker on the top corner ("New", "Free"). It wiggles on hover, still under reduced motion. */
  sticker?: ReactNode;
}

export type CallToActionProps = CallToActionBase &
  (
    | {
        /** Render the child element (an `a` or a router link) with the look, via Radix Slot. Only in the idle state. */
        asChild?: false;
        /**
         * Board B19: "loading" turns the button into a progress bar that fills with the bands
         * while the sticker waits; "done" shows doneLabel with a tick; "failed" a coral fill with
         * failedLabel and a triangle. Default "idle".
         */
        state?: CallToActionState;
        /** While loading, how far along, 0 to 100: the bar fills to it and the percentage shows. Omit when unknown: the bands run instead. */
        progress?: number;
        /** The in-progress verb, shown and announced while loading. Default "Working". */
        loadingLabel?: string;
        /** Shown and announced when done. Default "Done". */
        doneLabel?: string;
        /** Shown and announced when failed. Default "Failed, try again". */
        failedLabel?: string;
      }
    | { asChild: true; state?: never; progress?: never; loadingLabel?: never; doneLabel?: never; failedLabel?: never }
  );

const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

const stop = (event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
  event.preventDefault();
  event.stopPropagation();
};

function Arrow(): JSX.Element {
  return (
    <svg className="rt-cta__arrow" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M3 10h12M10 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}

function Tick(): JSX.Element {
  return (
    <svg className="rt-cta__glyph" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M3 10.5 8 15.5 17 5" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

function Triangle(): JSX.Element {
  return (
    <svg className="rt-cta__glyph" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M10 2 19 18H1z" fill="currentColor" />
    </svg>
  );
}

/**
 * The Bands call to action (DESIGN.md 13.4, boards B18 and B19): a big lift-and-press button
 * with a two-layer coral and teal shadow, an optional gold sticker, and a progress fill while
 * it works. Use one per screen, for the main step of a launch or onboarding page; Button covers
 * every other action. In Overprint it takes the theme's fill and shadow colours. Client
 * component (Radix Slot and the click guard).
 */
export function CallToAction(props: CallToActionProps): JSX.Element {
  const {
    look = "lift",
    tone = "primary",
    sticker,
    state = "idle",
    progress,
    loadingLabel = "Working",
    doneLabel = "Done",
    failedLabel = "Failed, try again",
    asChild = false,
    className,
    children,
    type,
    onClick,
    disabled = false,
    ...rest
  } = props;
  const loading = state === "loading";
  // As in Button, `disabled` maps to aria-disabled: the control stays focusable, and an asChild
  // link (where native disabled means nothing) is blocked too.
  const blocked = loading || disabled || rest["aria-disabled"] === true || rest["aria-disabled"] === "true";
  const known = loading && typeof progress === "number" && Number.isFinite(progress);
  const pct = known ? clamp(progress) : undefined;

  const shared = {
    ...rest,
    className: cx("rt-cta", className),
    "data-look": look,
    "data-tone": tone === "primary" ? undefined : tone,
    "data-state": state === "idle" ? undefined : state,
    "aria-busy": loading || undefined,
    "aria-disabled": loading || disabled || rest["aria-disabled"] || undefined,
    onClick,
    // Busy or aria-disabled: in the capture phase, before any child or bubble handler, a click,
    // a middle-click (auxclick, a new tab for a link) or Enter on an asChild link does nothing
    // and reaches no parent. As in Button.
    onClickCapture: blocked ? stop : rest.onClickCapture,
    onAuxClickCapture: blocked ? stop : rest.onAuxClickCapture,
    onKeyDownCapture:
      blocked && asChild
        ? (event: KeyboardEvent<HTMLButtonElement>) => {
            if (event.key === "Enter") stop(event);
          }
        : rest.onKeyDownCapture,
  };

  const stickerEl = sticker ? (
    <span className="rt-cta__sticker" aria-hidden="true">
      {sticker}
    </span>
  ) : null;

  const sheen =
    look === "sheen" ? (
      <span className="rt-cta__sheen" aria-hidden="true">
        <span />
      </span>
    ) : null;
  const slide =
    look === "slide" ? (
      <span className="rt-cta__bar rt-cta__slide" aria-hidden="true">
        <BandStrip run />
      </span>
    ) : null;

  if (asChild) {
    return (
      <Slot.Root {...shared} data-as-child="">
        {sheen}
        <Slot.Slottable>{blocked ? withoutActivation(children) : children}</Slot.Slottable>
        {look === "arrow" ? <Arrow /> : null}
        {look === "split" ? (
          <span className="rt-cta__tip">
            <Arrow />
          </span>
        ) : null}
        {slide}
        {stickerEl}
      </Slot.Root>
    );
  }

  const label = loading ? loadingLabel : state === "done" ? doneLabel : state === "failed" ? failedLabel : children;
  return (
    <>
      <button {...shared} type={type ?? "button"}>
        {state === "idle" ? sheen : null}
        {state === "done" ? <Tick /> : state === "failed" ? <Triangle /> : null}
        <span className="rt-cta__label">{label}</span>
        {known ? <span className="rt-cta__pct">{pct}%</span> : null}
        {state === "idle" && (look === "arrow" || look === "split") ? (
          <span className="rt-cta__tip">
            <Arrow />
          </span>
        ) : null}
        {state === "idle" ? slide : null}
        {loading ? (
          <span
            className="rt-cta__bar"
            data-known={known ? "" : undefined}
            style={known ? ({ "--_pct": `${pct}%` } as CSSProperties) : undefined}
            aria-hidden="true"
          >
            <BandStrip run={!known} />
          </span>
        ) : null}
        {stickerEl}
      </button>
      {/* The determinate progress, outside the button (whose children are presentational). */}
      {known ? <span role="progressbar" className="rt-visually-hidden" aria-label={loadingLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} /> : null}
      {/* Outside the button, always present, so the change is spoken (as in Button). */}
      <span role="status" className="rt-visually-hidden">
        {state === "idle" ? "" : label}
      </span>
    </>
  );
}
