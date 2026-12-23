"use client";
import { type ComponentPropsWithoutRef, type ElementType, type JSX, type MouseEvent, type ReactNode, useEffect, useId, useRef } from "react";
import { cx } from "../internal/cx";

export interface MenuProps extends Omit<ComponentPropsWithoutRef<"details">, "children" | "open"> {
  /** What the button says. An icon alone needs words too, in an `rt-visually-hidden` span. */
  label: ReactNode;
  /** MenuLinks, MenuChoice and MenuActions, with a dotted line between them. */
  children: ReactNode;
  /** Which end of the button the list lines up with. It moves over when it would leave the screen. Default "start". */
  align?: "start" | "end";
  /** Board B35, the row you are on. "fill" (A, default): filled, with a tick. "tick" (B): the tick alone. "bar" (C): a tint and a bar at the start. */
  currentLook?: "fill" | "tick" | "bar";
  /** Board B35, a row that deletes. "mark" (A, default): the danger shape before the word. "fill" (B): a red row (outlined in a dark form). */
  dangerLook?: "mark" | "fill";
  /** Board B35, at 600px and below. "under" (A, default): under its button. "sheet" (B): from the bottom of the screen, with a close button. */
  phone?: "under" | "sheet";
  /** The word on the sheet's close button. Default "Close". */
  closeLabel?: string;
}

export interface MenuLinkItem {
  label: ReactNode;
  href: string;
  /** The page you are on: aria-current="page" and the current look. */
  current?: boolean;
  /** Before the label. Decorative: the label names the row. */
  icon?: ReactNode;
}

export interface MenuLinksProps {
  /** Names the navigation. */
  label: string;
  items: MenuLinkItem[];
  /** The link component, such as next/link. Default "a". */
  linkComponent?: ElementType;
}

export interface MenuOption {
  value: string;
  label: ReactNode;
  /** Before the label. Decorative: the label names the row. */
  icon?: ReactNode;
}

export interface MenuChoiceProps {
  /** Names the group of choices. */
  label: string;
  options: MenuOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Form field name. */
  name?: string;
}

export interface MenuAction {
  label: ReactNode;
  onSelect: () => void;
  /** Before the label. Decorative: the label names the row. */
  icon?: ReactNode;
  /** It deletes something: the danger look. Ask first, in a ConfirmDialog. */
  destructive?: boolean;
}

export interface MenuActionsProps {
  items: MenuAction[];
}

const Mark = ({ d, className }: { d: string; className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

const Tick = () => <Mark className="rt-menu__tick" d="M3.5 10.5l4.5 4.5L16.5 5" />;

const Icon = ({ children }: { children: ReactNode }) =>
  children ? (
    <span className="rt-menu__icon" aria-hidden="true">
      {children}
    </span>
  ) : null;

/** The least room between the list and the side of the screen. */
const EDGE = 16;

/** Moves a list that would leave the screen back in. */
function keepOnScreen(details: HTMLDetailsElement, list: HTMLElement) {
  list.style.translate = "";
  if (!details.open || getComputedStyle(list).position === "fixed") return;
  const { left, right } = list.getBoundingClientRect();
  const over = right - (document.documentElement.clientWidth - EDGE);
  const by = over > 0 ? -over : Math.max(0, EDGE - left);
  if (by) list.style.translate = `${by}px`;
}

/**
 * Menu (DESIGN.md 3.22, board B35): a button that opens a short list of places to go, choices or things to do.
 * On the native `details` element, so its links and choices work before or without JavaScript, and it is a plain
 * list to assistive technology: Tab moves through it. Escape, a press elsewhere, the focus leaving, a link and an
 * action close it; a choice leaves it open. The list sits beside its button in the page, so a box that clips or
 * scrolls cuts it off. Client component.
 */
export function Menu({
  label,
  children,
  align = "start",
  currentLook = "fill",
  dangerLook = "mark",
  phone = "under",
  closeLabel = "Close",
  className,
  ...rest
}: MenuProps): JSX.Element {
  const root = useRef<HTMLDetailsElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const close = (refocus: boolean) => {
    root.current?.removeAttribute("open");
    if (refocus) root.current?.querySelector("summary")?.focus();
  };

  useEffect(() => {
    const details = root.current;
    if (!details) return;
    const shut = () => details.removeAttribute("open");
    const elsewhere = ({ target }: Event) => {
      if (!details.contains(target as Node)) shut();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !details.open) return;
      const inside = details.contains(document.activeElement);
      shut();
      if (inside) details.querySelector("summary")?.focus();
    };
    // Before the next paint, so the list is never seen in the wrong place.
    const place = () => list.current && keepOnScreen(details, list.current);
    const opened = new MutationObserver(place);
    opened.observe(details, { attributes: true, attributeFilter: ["open"] });
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", elsewhere);
    document.addEventListener("focusin", elsewhere);
    document.addEventListener("keydown", escape);
    // Back can bring the page as it was left, with the menu open.
    window.addEventListener("pagehide", shut);
    return () => {
      opened.disconnect();
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", elsewhere);
      document.removeEventListener("focusin", elsewhere);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("pagehide", shut);
    };
  }, []);

  // On the way down: the list is shut and its button focused before the row's own handler, so a dialog that it
  // opens gives the focus back to the button.
  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("a[href], .rt-menu__item[type=button]")) close(true);
  };

  return (
    <details {...rest} ref={root} className={cx("rt-menu", className)} data-align={align} data-current-look={currentLook} data-danger-look={dangerLook} data-phone={phone}>
      <summary className="rt-menu__button">
        {label}
        <Mark className="rt-menu__chevron" d="M4 7l6 6 6-6" />
      </summary>
      <div ref={list} className="rt-menu__list" data-rt-ground-label="" onClickCapture={onClickCapture}>
        {children}
        {phone === "sheet" ? (
          <button type="button" className="rt-menu__close" onClick={() => close(true)}>
            {closeLabel}
          </button>
        ) : null}
      </div>
    </details>
  );
}

/** Places to go, inside a Menu: a navigation with a list of links. */
export function MenuLinks({ label, items, linkComponent: LinkTag = "a" }: MenuLinksProps): JSX.Element {
  return (
    <nav aria-label={label}>
      <ul className="rt-menu__rows">
        {items.map((item) => (
          <li key={item.href}>
            <LinkTag className="rt-menu__item" href={item.href} aria-current={item.current ? "page" : undefined}>
              <Icon>{item.icon}</Icon>
              <span className="rt-menu__label">{item.label}</span>
              <Tick />
            </LinkTag>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A choice of one, inside a Menu: native radios, so the arrow keys move the choice. */
export function MenuChoice({ label, options, value, defaultValue, onValueChange, name }: MenuChoiceProps): JSX.Element {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value} className="rt-menu__item">
          <input
            className="rt-visually-hidden"
            type="radio"
            name={name ?? id}
            value={option.value}
            {...(value === undefined ? { defaultChecked: option.value === defaultValue } : { checked: option.value === value })}
            onChange={() => onValueChange?.(option.value)}
          />
          <Icon>{option.icon}</Icon>
          <span className="rt-menu__label">{option.label}</span>
          <Tick />
        </label>
      ))}
    </div>
  );
}

/** Things to do, inside a Menu: a list of buttons. Put what deletes in a MenuActions of its own, so a line parts it from the rest. */
export function MenuActions({ items }: MenuActionsProps): JSX.Element {
  return (
    <ul className="rt-menu__rows">
      {items.map((item, i) => (
        <li key={i}>
          <button type="button" className="rt-menu__item" data-danger={item.destructive ? "" : undefined} onClick={item.onSelect}>
            <Icon>{item.icon}</Icon>
            <span className="rt-menu__label">{item.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
