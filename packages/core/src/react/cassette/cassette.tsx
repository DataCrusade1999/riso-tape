import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

export interface CassetteProps extends Omit<ComponentProps<"svg">, "name"> {
  /** The label window text, in the page's display face, misregistered. */
  name: string;
  /** idle turns slowly (7s), live faster (2.4s), off stops. A linked ancestor's hover or focus speeds them to 1.2s. */
  reels?: "idle" | "live" | "off";
  /** empty shows "No tape" and no reels. */
  state?: "tape" | "empty";
  /** Default "No tape". */
  emptyLabel?: string;
  /** Default true: hidden from assistive tech (the page says the name in text). false gives role="img" and a title. */
  decorative?: boolean;
  /** Each theme's second colouring (data-variant="alt"): Bands a bubblegum shell with ultraviolet band and tape, Gazette a sunk-paper shell with a carbon window. Overprint has one in the dark theme only: a night shell edged in paper. Default "default". */
  variant?: "default" | "alt";
}

const SPOKES = [0, 60, 120];

function Reel({ cx: x }: { cx: number }): JSX.Element {
  return (
    <g className="rt-cassette__reel">
      <circle cx={x} cy={174} r={28} className="rt-cassette__hub" />
      {SPOKES.map((a) => (
        <line key={a} x1={x} y1={150} x2={x} y2={198} className="rt-cassette__spoke" transform={`rotate(${a} ${x} 174)`} />
      ))}
      <circle cx={x} cy={174} r={7} className="rt-cassette__axle" />
    </g>
  );
}

/**
 * The 2D cassette (plan 3.22): an SVG on a 520 by 330 viewBox that scales with its column (up
 * to 760px) so swapping it with the app's 3D build causes no shift. A pink shell with a navy
 * border, a label window with the misregistered name and a blue band, a tape window with two
 * turning reels, a blue multiply trapezoid and four screws. Reels stop under reduced motion.
 * Bands and Gazette recolour it through CSS (an ultraviolet shell with gold tape; a carbon shell
 * with press-blue ink); `variant="alt"` picks each theme's second look.
 * Server-safe.
 */
export function Cassette({ name, reels = "idle", state = "tape", emptyLabel = "No tape", decorative = true, variant = "default", className, ...rest }: CassetteProps): JSX.Element {
  // Not decorative: an image whose <title> (its first child) names it; no id needed, so no hook.
  const a11y = decorative ? { "aria-hidden": true, focusable: false } : { role: "img" };
  return (
    <svg {...rest} {...a11y} viewBox="0 0 520 330" className={cx("rt-cassette", className)} data-reels={state === "empty" ? "off" : reels} data-state={state} data-variant={variant === "alt" ? "alt" : undefined}>
      {decorative ? null : <title>{state === "empty" ? emptyLabel : name}</title>}
      <rect x={1} y={1} width={518} height={328} rx={16} className="rt-cassette__shell" />
      {[
        [20, 20],
        [500, 20],
        [20, 310],
        [500, 310],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} className="rt-cassette__screw">
          <circle cx={x} cy={y} r={7} />
          <line x1={(x as number) - 4} y1={y} x2={(x as number) + 4} y2={y} />
        </g>
      ))}
      <rect x={40} y={26} width={440} height={76} rx={6} className="rt-cassette__label" />
      <rect x={41} y={86} width={438} height={15} className="rt-cassette__band" />
      <text x={260} y={70} textAnchor="middle" className="rt-cassette__name rt-cassette__ghost" aria-hidden="true">
        {name}
      </text>
      <text x={260} y={70} textAnchor="middle" className="rt-cassette__name">
        {name}
      </text>
      <rect x={112} y={130} width={296} height={88} rx={10} className="rt-cassette__window" />
      {state === "empty" ? (
        <text x={260} y={182} textAnchor="middle" className="rt-cassette__empty">
          {emptyLabel}
        </text>
      ) : (
        <>
          <Reel cx={170} />
          <Reel cx={350} />
        </>
      )}
      <polygon points="126,329 150,256 370,256 394,329" className="rt-cassette__trapezoid" />
    </svg>
  );
}
