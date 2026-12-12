"use client";
import { Slot } from "radix-ui";
import {
  cloneElement,
  type ComponentProps,
  isValidElement,
  type JSX,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
} from "react";
import { BandStrip } from "../internal/band-strip";
import { cx } from "../internal/cx";

export type ButtonVariant = "primary" | "secondary" | "deep" | "ghost" | "danger" | "quiet-danger";

interface ButtonBase extends ComponentProps<"button"> {
  /**
   * Look and weight (DESIGN.md 3.2). "primary" is the one main action on a screen; "secondary"
   * everything else; "deep" only where the live board uses it; "ghost" toolbar and inline
   * actions; "danger" a destructive action inside a confirm; "quiet-danger" a destructive
   * action in a list row. Default "secondary".
   */
  variant?: ButtonVariant;
  /** Ghost hover look (board B10): "border" dotted blue (default), "fill" sunk paper, "underline" a 3px blue underline. */
  ghostHover?: "border" | "fill" | "underline";
  /** Loader look while loading (board B12): "bar" the ink bar (default), "steps" three filling squares, "reels" a turning hub. */
  loader?: "bar" | "steps" | "reels";
  /** The in-progress verb shown and announced while loading ("Saving"). Keep it short: the button is as wide as the longer label. */
  loadingLabel?: string;
  /** A 20px decorative glyph before the label. */
  icon?: ReactNode;
  /** Full width at 600px and below, for a lone action at the bottom of a phone screen. Default false. */
  fullWidthOnPhone?: boolean;
  /** With aria-disabled, a helper line under the button saying why, linked by aria-describedby. */
  disabledReason?: string;
}

export type ButtonProps = ButtonBase &
  (
    | {
        /** Render the child element (an `a` or a router link) with the button's look, via Radix Slot. Cannot combine with loading. */
        asChild?: false;
        /** Busy: aria-busy, the label swaps to loadingLabel, a loader runs, and clicks are ignored. Default false. */
        loading?: boolean;
      }
    | { asChild: true; loading?: never }
  );

const nodeEnv = (): string | undefined =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;

const isTrue = (v: unknown): boolean => v === true || v === "true";

/**
 * Button (DESIGN.md 3.2, plan 3.2). Disabled is `aria-disabled`, not the `disabled`
 * attribute (a `disabled` prop is mapped to it), so it stays focusable and can say why; its clicks are swallowed and a submit
 * button does not submit. Client component (Radix Slot and event handling).
 */
export function Button(props: ButtonProps): JSX.Element {
  const {
    variant = "secondary",
    ghostHover,
    loader = "bar",
    loading = false,
    loadingLabel,
    icon,
    fullWidthOnPhone = false,
    disabledReason,
    asChild = false,
    className,
    children,
    type,
    onClick,
    onKeyDown,
    "aria-describedby": describedBy,
    // The native attribute would make the button inert and unfocusable; it maps to the designed aria-disabled state.
    disabled: nativeDisabled,
    ...rest
  } = props;
  const disabled = isTrue(rest["aria-disabled"]) || nativeDisabled === true;
  const reasonId = useId();
  const showReason = disabled && Boolean(disabledReason);

  useEffect(() => {
    if (loading && !loadingLabel && nodeEnv() !== "production") {
      console.warn("riso-tape Button: loading without loadingLabel; pass the in-progress verb, such as \"Saving\".");
    }
  }, [loading, loadingLabel]);

  const swallow = disabled || loading;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (swallow) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  };
  // An aria-disabled link must not follow on Enter either (a button's Enter goes through click).
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (swallow && asChild && event.key === "Enter") {
      event.preventDefault();
      return;
    }
    onKeyDown?.(event);
  };

  const shared = {
    ...rest,
    "aria-disabled": disabled || undefined,
    className: cx("rt-button", className),
    "data-variant": variant,
    "data-ghost-hover": variant === "ghost" && ghostHover && ghostHover !== "border" ? ghostHover : undefined,
    "data-loader": loading ? loader : undefined,
    "data-full-phone": fullWidthOnPhone ? "" : undefined,
    "aria-busy": loading || undefined,
    "aria-describedby": cx(describedBy, showReason && reasonId),
    onClick: handleClick,
    // Capture phase: with asChild, Slot calls the child's own onClick before ours, so a
    // disabled or busy button stops the click here, before any bubble handler runs.
    onClickCapture: swallow ? (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
    } : rest.onClickCapture,
    // A middle-click fires auxclick, not click: a disabled or busy asChild link must not open in a new tab either.
    onAuxClickCapture: swallow ? (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
    } : rest.onAuxClickCapture,
    // Likewise Enter on a disabled or busy asChild link: stopped before the child's onKeyDown.
    onKeyDownCapture:
      swallow && asChild
        ? (event: KeyboardEvent<HTMLButtonElement>) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
            }
          }
        : rest.onKeyDownCapture,
    onKeyDown: handleKeyDown,
  };

  const reason = showReason ? (
    <span id={reasonId} className="rt-button__reason">
      {disabledReason}
    </span>
  ) : null;
  // The button and its reason share a wrapper, so the reason stays under the button even when
  // the parent is a flex row (#177). The wrapper is always rendered (display: contents, so
  // layout-neutral, until a reason shows): adding or removing the reason never remounts the
  // button, which would drop focus.
  const stack = (content: JSX.Element): JSX.Element => (
    <span className="rt-button-stack" data-reason={showReason ? "" : undefined} data-full-phone={fullWidthOnPhone ? "" : undefined}>
      {content}
    </span>
  );

  if (asChild) {
    return stack(
      <>
        <Slot.Root {...shared}>
          {icon ? (
            <span className="rt-button__icon" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <Slot.Slottable>{swallow ? withoutActivation(children) : children}</Slot.Slottable>
        </Slot.Root>
        {reason}
      </>,
    );
  }

  return stack(
    <>
      <button {...shared} type={type ?? "button"}>
        {loader === "reels" ? <ReelHub active={loading} /> : null}
        {icon ? (
          <span className="rt-button__icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="rt-button__labels">
          <span className="rt-button__label" data-active={loading && loadingLabel ? "false" : "true"}>
            {children}
          </span>
          {loadingLabel ? (
            <span className="rt-button__label" data-active={loading ? "true" : "false"}>
              {loadingLabel}
            </span>
          ) : null}
        </span>
        {loader === "steps" ? (
          <span className="rt-button__steps" data-active={loading ? "true" : "false"} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        ) : null}
        {loading && loader === "bar" ? (
          <span className="rt-button__bar" aria-hidden="true">
            {/* Shown only under Bands (button.css): the band-fill bar. */}
            <BandStrip run />
          </span>
        ) : null}
      </button>
      {/* Outside the button: a button's children are presentational, and a name change on a
          focused button is not reliably announced. Always present, so the change is spoken. */}
      <span role="status" className="rt-visually-hidden">
        {loading ? (loadingLabel ?? "Loading") : ""}
      </span>
      {reason}
    </>,
  );
}

const ACTIVATION = ["onClick", "onClickCapture", "onAuxClick", "onAuxClickCapture", "onKeyDown", "onKeyDownCapture", "onPointerDown", "onPointerDownCapture", "onPointerUp", "onPointerUpCapture", "onMouseDown", "onMouseDownCapture", "onMouseUp", "onMouseUpCapture"];

// While disabled or busy, an asChild child loses its own activation handlers: Slot would
// otherwise run them (capture and bubble) before Button's guards on the same element.
function withoutActivation(children: ReactNode): ReactNode {
  if (!isValidElement(children)) return children;
  const props = children.props as Record<string, unknown>;
  if (!ACTIVATION.some((k) => props[k] !== undefined)) return children;
  return cloneElement(children as ReactElement<Record<string, unknown>>, Object.fromEntries(ACTIVATION.map((k) => [k, undefined])));
}

// Rendered whenever the loader is chosen, hidden until loading, so the width never changes.
function ReelHub({ active }: { active: boolean }): JSX.Element {
  return (
    <svg className="rt-button__reel" data-active={active ? "true" : "false"} viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M7 1v12M1.8 4l10.4 6M1.8 10l10.4-6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
