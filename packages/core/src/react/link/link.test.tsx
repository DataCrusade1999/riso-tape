// Link (plan 3.3, batch 2).
import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Link } from "./link";

describe("Link", () => {
  test("a plain link: the class, no glyph, no rel added", () => {
    render(<Link href="/blog">Blog</Link>);
    const link = screen.getByRole("link", { name: "Blog" });
    expect(link.className).toBe("rt-link");
    expect(link.hasAttribute("rel")).toBe(false);
    expect(link.querySelector("svg")).toBeNull();
  });

  test("external: decorative glyph and rel noopener noreferrer, merged with the caller's rel", () => {
    render(
      <Link href="https://example.com" external rel="me">
        Example
      </Link>,
    );
    const link = screen.getByRole("link", { name: "Example" });
    expect(link.getAttribute("rel")).toBe("me noopener noreferrer");
    expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  test("external with target=_blank says it opens a new tab; without it, it does not", () => {
    render(
      <>
        <Link href="https://a.example" external target="_blank">
          A
        </Link>
        <Link href="https://b.example" external>
          B
        </Link>
      </>,
    );
    expect(screen.getByRole("link", { name: /^A ?\(opens in a new tab\)$/ })).toBeDefined();
    expect(screen.getByRole("link", { name: "B" })).toBeDefined();
  });

  test("nav, inline and aria-current pass through as attributes", () => {
    render(
      <>
        <Link href="/" nav aria-current="page">
          Home
        </Link>
        <Link href="/x" inline>
          x
        </Link>
      </>,
    );
    const home = screen.getByRole("link", { name: "Home" });
    expect(home.hasAttribute("data-nav")).toBe(true);
    expect(home.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "x" }).hasAttribute("data-inline")).toBe(true);
  });

  test("asChild styles a router link", () => {
    const RouterLink = (props: ComponentProps<"a">) => <a data-router="" {...props} />;
    render(
      <Link asChild>
        <RouterLink href="/tools">Tools</RouterLink>
      </Link>,
    );
    const link = screen.getByRole("link", { name: "Tools" });
    expect(link.className).toBe("rt-link");
    expect(link.hasAttribute("data-router")).toBe(true);
  });

  test("asChild keeps the external glyph and the new-tab text inside the child", () => {
    const RouterLink = (props: ComponentProps<"a">) => <a data-router="" {...props} />;
    render(
      <Link asChild external target="_blank">
        <RouterLink href="https://example.com">Example</RouterLink>
      </Link>,
    );
    const link = screen.getByRole("link", { name: /^Example ?\(opens in a new tab\)$/ });
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(link.querySelector("svg.rt-link__external")).not.toBeNull();
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  test("asChild: the child's own target and rel count; external tokens are merged into its rel", () => {
    const RouterLink = (props: ComponentProps<"a">) => <a {...props} />;
    render(
      <Link asChild external>
        <RouterLink href="https://example.com" target="_blank" rel="me">
          Example
        </RouterLink>
      </Link>,
    );
    const link = screen.getByRole("link", { name: /^Example ?\(opens in a new tab\)$/ });
    expect(link.getAttribute("rel")).toBe("me noopener noreferrer");
  });

  test("axe clean and hydrates cleanly", async () => {
    const tree = (
      <p>
        Read the <Link href="/a" inline>notes</Link> or visit{" "}
        <Link href="https://example.com" external target="_blank">
          the example
        </Link>
        .
      </p>
    );
    const { container } = render(tree);
    await expectNoA11yViolations(container);
    const { unmount } = await expectCleanHydration(tree);
    unmount();
  });
});
