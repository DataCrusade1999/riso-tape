import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";

export interface StepItem {
  title: ReactNode;
  /** A line or two under the title. */
  body?: ReactNode;
  /** Anything the step shows, such as a CodeBlock: beside the text in a wide list, under it in a narrow one. */
  content?: ReactNode;
}

export interface StepsProps extends Omit<ComponentProps<"ol">, "children" | "reversed"> {
  items: StepItem[];
  /** The first number. Default 1. */
  start?: number;
  /** The level of each step's heading. Default "h3". */
  headingAs?: "h2" | "h3" | "h4";
  /** Hidden word before the number in each heading: "Step 1: Install it". Default "Step". */
  stepLabel?: string;
  /** Board B27. "filled" (default): a filled square. "track": circles on a dotted line. "numeral": big numbers with no box. */
  look?: "filled" | "track" | "numeral";
}

/**
 * Numbered steps (board B27): an ordered list with a heading for each step. The drawn number is
 * hidden from screen readers and the heading says it, so it is heard once. Server-safe.
 */
export function Steps({ items, start = 1, headingAs: Heading = "h3", stepLabel = "Step", look = "filled", className, ...rest }: StepsProps): JSX.Element {
  return (
    // role="list" keeps the list announced in Safari, where list-style: none drops it.
    <ol role="list" {...rest} start={start} className={cx("rt-steps", className)} data-look={look}>
      {items.map((item, i) => (
        <li key={i} className="rt-steps__step">
          <span className="rt-steps__number" aria-hidden="true">
            {start + i}
          </span>
          <div className="rt-steps__text">
            <Heading className="rt-steps__title">
              <span className="rt-visually-hidden">{`${stepLabel} ${start + i}:`}</span>{" "}
              {item.title}
            </Heading>
            {item.body ? <p className="rt-steps__body">{item.body}</p> : null}
          </div>
          {item.content ? <div className="rt-steps__content">{item.content}</div> : null}
        </li>
      ))}
    </ol>
  );
}
