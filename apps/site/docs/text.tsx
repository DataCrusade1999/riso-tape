import { Fragment } from "react";
import { Link } from "@datacrusade1999/riso-tape/react";

/** Prints a line of docs text: `code`, and [words](slug) as a link to another docs page. */
export function Text({ children }: { children: string }) {
  return children.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    if (part.startsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Link key={i} inline href={`/docs/${link[2]}/`}>
          {link[1]}
        </Link>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}
