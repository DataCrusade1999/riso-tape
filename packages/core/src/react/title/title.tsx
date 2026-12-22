import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

export interface TitleProps extends Omit<ComponentProps<"h1">, "children"> {
  /** The words, as plain text: they are printed again behind themselves. Six words or fewer (DESIGN.md 2.6). */
  children: string;
  /** The heading level. Default "h1". */
  as?: "h1" | "h2" | "h3";
  /** "display" (default) grows from 52 to 112px, "name" from 52 to 150px, "heading" from 40 to 56px. */
  size?: "display" | "name" | "heading";
  /**
   * Board B26. "print" (default): the text ink over pink, or bubblegum in Bands; Gazette prints one
   * ink in blackletter. "bright": the theme's own colour on top (Gazette: the condensed face).
   * "layered": two inks behind (Gazette: one, pink).
   */
  look?: "print" | "bright" | "layered";
  /** "theme" (default), or "display" for the page's own display face (--rt-display-font). */
  face?: "theme" | "display";
  /** No second ink: for a face that carries its own shadow, such as Bungee Shade or Tilt Prism. */
  plain?: boolean;
}

/**
 * The signature title: big type printed slightly out of register (DESIGN.md 2.5, board B26). The
 * second ink is a hidden copy, so the words are read, found and copied once. No size is under
 * 40px, the smallest that takes a second ink. Server-safe.
 */
export function Title({ children, as: Heading = "h1", size = "display", look = "print", face = "theme", plain = false, className, ...rest }: TitleProps): JSX.Element {
  const ghosts = plain ? [] : look === "layered" ? [2, 1] : [1];
  return (
    <Heading {...rest} className={cx("rt-title", className)} data-size={size} data-look={look} data-face={face === "display" ? "display" : undefined}>
      {ghosts.map((layer) => (
        <span key={layer} className="rt-title__ghost" data-layer={layer} aria-hidden="true">
          {children}
        </span>
      ))}
      <span className="rt-title__text">{children}</span>
    </Heading>
  );
}
