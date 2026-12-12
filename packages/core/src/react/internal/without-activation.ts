import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

const ACTIVATION = ["onClick", "onClickCapture", "onAuxClick", "onAuxClickCapture", "onKeyDown", "onKeyDownCapture", "onPointerDown", "onPointerDownCapture", "onPointerUp", "onPointerUpCapture", "onMouseDown", "onMouseDownCapture", "onMouseUp", "onMouseUpCapture"];

/**
 * While disabled or busy, an asChild child loses its own activation handlers: Slot would
 * otherwise run them (capture and bubble) before the component's guards on the same element.
 * Used by Button and CallToAction.
 */
export function withoutActivation(children: ReactNode): ReactNode {
  if (!isValidElement(children)) return children;
  const props = children.props as Record<string, unknown>;
  if (!ACTIVATION.some((k) => props[k] !== undefined)) return children;
  return cloneElement(children as ReactElement<Record<string, unknown>>, Object.fromEntries(ACTIVATION.map((k) => [k, undefined])));
}
