// Menu (board B35): a native details element with links, a choice or actions inside.
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Menu, MenuActions, MenuChoice, MenuLinks } from "./menu";

const links = <MenuLinks label="Docs" items={[{ label: "Overview", href: "#overview", current: true }, { label: "Get started", href: "#start" }]} />;
const options = [{ value: "new", label: "Newest first" }, { value: "old", label: "Oldest first" }];
const details = () => document.querySelector("details")!;
const button = () => document.querySelector("summary")!;

describe("Menu", () => {
  test("is closed at first, opens from its button, and holds the three kinds of list", async () => {
    const { container } = render(
      <Menu label="More" className="mine">
        {links}
        <MenuChoice label="Sort by" options={options} defaultValue="new" />
        <MenuActions items={[{ label: "Delete", onSelect: () => {}, destructive: true, icon: <svg /> }]} />
      </Menu>,
    );
    expect(details()).toHaveClass("rt-menu", "mine");
    expect(details()).not.toHaveAttribute("open");
    expect(details()).toHaveAttribute("data-current-look", "fill");
    expect(details()).toHaveAttribute("data-danger-look", "mark");
    expect(details()).toHaveAttribute("data-phone", "under");
    fireEvent.click(button());
    expect(details()).toHaveAttribute("open");
    const nav = screen.getByRole("navigation", { name: "Docs" });
    expect(within(nav).getAllByRole("link").map((a) => a.getAttribute("aria-current"))).toEqual(["page", null]);
    expect(screen.getByRole("radiogroup", { name: "Sort by" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute("data-danger", "");
    await expectNoA11yViolations(container);
  });

  test("its links and choices are in the server's HTML, and it hydrates cleanly", async () => {
    const menu = (
      <Menu label="Docs">
        {links}
        <MenuChoice label="Sort by" options={options} defaultValue="old" />
      </Menu>
    );
    const html = renderToString(menu);
    expect(html).toContain('href="#start"');
    expect(html).toMatch(/checked=""[^>]*value="old"|value="old"[^>]*checked=""/);
    const { unmount } = await expectCleanHydration(menu);
    unmount();
  });

  test("a choice reports what is picked and leaves the list open", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const menu = (value: string) => (
      <Menu label="Sort">
        <MenuChoice label="Sort by" options={options} value={value} onValueChange={onValueChange} />
      </Menu>
    );
    const { rerender } = render(menu("new"));
    await user.click(button());
    await user.click(screen.getByText("Oldest first"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("old");
    expect(screen.getByRole("radio", { name: "Newest first" })).toBeChecked();
    rerender(menu("old"));
    expect(screen.getByRole("radio", { name: "Oldest first" })).toBeChecked();
    expect(details()).toHaveAttribute("open");
  });

  test("an action closes the list and focuses its button before it runs", async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    render(
      <Menu label="More">
        <MenuActions items={[{ label: "Copy link", onSelect: () => seen.push(details().open, document.activeElement === button()) }]} />
      </Menu>,
    );
    await user.click(button());
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(seen).toEqual([false, true]);
  });

  test("Escape, a press elsewhere, the focus leaving and a link close it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Menu label="Docs">{links}</Menu>
        <button type="button">After</button>
      </>,
    );
    await user.click(button());
    screen.getByRole("link", { name: "Get started" }).focus();
    await user.keyboard("{Escape}");
    expect(details()).not.toHaveAttribute("open");
    expect(button()).toHaveFocus();

    await user.click(button());
    await user.click(document.body);
    expect(details()).not.toHaveAttribute("open");
    expect(button()).not.toHaveFocus();

    await user.click(button());
    screen.getByRole("button", { name: "After" }).focus();
    expect(details()).not.toHaveAttribute("open");

    await user.click(button());
    await user.click(screen.getByRole("link", { name: "Get started" }));
    expect(details()).not.toHaveAttribute("open");
  });

  test("moves its list back when it would leave the screen", async () => {
    const user = userEvent.setup();
    render(<Menu label="Docs">{links}</Menu>);
    const list = document.querySelector<HTMLElement>(".rt-menu__list")!;
    const at = (left: number) => vi.spyOn(list, "getBoundingClientRect").mockReturnValue({ left, right: left + 200 } as DOMRect);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(390);
    for (const [left, translate] of [[300, "-126px"], [-20, "36px"], [40, ""]] as const) {
      at(left);
      await user.click(button());
      await vi.waitFor(() => expect(list.style.translate).toBe(translate));
      await user.click(button());
    }
    // A phone turned on its side with the menu open.
    at(300);
    await user.click(button());
    await vi.waitFor(() => expect(list.style.translate).toBe("-126px"));
    at(40);
    fireEvent(window, new Event("resize"));
    expect(list.style.translate).toBe("");
  });

  test("the sheet has a close button", async () => {
    const user = userEvent.setup();
    render(<Menu label="Docs" phone="sheet" closeLabel="Shut">{links}</Menu>);
    await user.click(button());
    await user.click(screen.getByRole("button", { name: "Shut" }));
    expect(details()).not.toHaveAttribute("open");
    expect(button()).toHaveFocus();
  });
});
