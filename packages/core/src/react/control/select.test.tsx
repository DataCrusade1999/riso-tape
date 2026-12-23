// Select (plan 3.6, board B23): the Radix list on desktop, the phone's own picker, form
// submission for both, errors, axe and SSR.
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { resetMedia, setMedia } from "../../../test/react/media";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Select } from "./select";

const PHONE = "(pointer: coarse), (max-width: 600px)";
const OPTIONS = [
  { value: "hour", label: "Last hour", group: "Recent" },
  { value: "day", label: "Today", group: "Recent" },
  { value: "week", label: "Last 7 days" },
  { value: "custom", label: "Custom range", disabled: true },
];

afterEach(() => resetMedia());

describe("Select, desktop", () => {
  test("the label names the trigger; the list opens, groups and picks", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select label="Range" options={OPTIONS} placeholder="Pick a range" onValueChange={onValueChange} />);
    const trigger = screen.getByRole("combobox", { name: "Range" });
    expect(trigger.textContent).toContain("Pick a range");
    expect(trigger.hasAttribute("data-placeholder")).toBe(true);
    await user.click(trigger);
    const list = await screen.findByRole("listbox");
    expect(within(list).getByText("Recent").className).toContain("rt-select__group");
    const custom = within(list).getByRole("option", { name: "Custom range Not available" });
    expect(custom.getAttribute("aria-disabled")).toBe("true");
    expect(custom.textContent).toContain("Not available");
    await user.click(within(list).getByRole("option", { name: "Today" }));
    expect(onValueChange).toHaveBeenCalledWith("day");
    expect(trigger.textContent).toContain("Today");
  });

  test("the list takes the theme of the section the field is in", async () => {
    const user = userEvent.setup();
    render(
      <section data-theme="dark">
        <Select label="Range" options={OPTIONS} />
      </section>,
    );
    await user.click(screen.getByRole("combobox", { name: "Range" }));
    await screen.findByRole("listbox");
    expect(document.querySelector(".rt-select__content")?.getAttribute("data-theme")).toBe("dark");
  });

  test("the hidden native select submits the name with the form", () => {
    render(
      <form data-testid="form">
        <Select label="Range" name="range" options={OPTIONS} defaultValue="week" />
      </form>,
    );
    const data = new FormData(screen.getByTestId("form") as HTMLFormElement);
    expect(data.get("range")).toBe("week");
  });

  test("error, helper and required reach the trigger", () => {
    render(<Select label="Range" options={OPTIONS} helper="Applies to every chart." error="Choose a range first." required />);
    const trigger = screen.getByRole("combobox", { name: /^Range ?\(required\)$/ });
    expect(trigger.getAttribute("aria-invalid")).toBe("true");
    const described = (trigger.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Applies to every chart.", "Choose a range first."]);
  });

  test("no options shows a disabled No options row", async () => {
    const user = userEvent.setup();
    render(<Select label="Host" options={[]} />);
    await user.click(screen.getByRole("combobox", { name: "Host" }));
    const row = within(await screen.findByRole("listbox")).getByRole("option", { name: "No options" });
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });
});

describe("Select, phone", () => {
  test("a coarse pointer or 600px and under swaps in the native select", () => {
    setMedia(PHONE, true);
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <Select label="Range" name="range" options={OPTIONS} placeholder="Pick a range" onValueChange={onValueChange} />
      </form>,
    );
    const select = screen.getByRole("combobox", { name: "Range" }) as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");
    expect(select.querySelector("optgroup")?.getAttribute("label")).toBe("Recent");
    expect((select.querySelector('option[value="custom"]') as HTMLOptionElement).disabled).toBe(true);
    act(() => {
      select.value = "day";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(onValueChange).toHaveBeenCalledWith("day");
    expect(new FormData(screen.getByTestId("form") as HTMLFormElement).get("range")).toBe("day");
  });

  test("native={true} forces it; native={false} keeps the list on a phone", () => {
    setMedia(PHONE, true);
    render(
      <>
        <Select label="A" options={OPTIONS} native />
        <Select label="B" options={OPTIONS} native={false} />
      </>,
    );
    expect(screen.getByRole("combobox", { name: "A" }).tagName).toBe("SELECT");
    expect(screen.getByRole("combobox", { name: "B" }).tagName).toBe("BUTTON");
  });

  test('a controlled value of "" with no placeholder keeps the native select empty', () => {
    render(<Select label="Range" options={OPTIONS} value="" onValueChange={() => {}} native />);
    expect((screen.getByRole("combobox", { name: "Range" }) as HTMLSelectElement).value).toBe("");
  });
});

describe("Select, both", () => {
  test("no axe violations: desktop closed and open, and native", async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<Select label="Range" options={OPTIONS} defaultValue="day" error="Fix it." />);
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole("combobox", { name: "Range" }));
    await screen.findByRole("listbox");
    await expectNoA11yViolations(document.body);
    unmount();
    setMedia(PHONE, true);
    const native = render(<Select label="Range" options={OPTIONS} helper="Help." />);
    await expectNoA11yViolations(native.container);
  });

  test.each([
    ["native", true],
    ["list", false],
  ])("a form reset returns the %s select to its default and reports it", async (_, native) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <Select label="Range" name="range" options={OPTIONS} defaultValue="week" native={native} onValueChange={onValueChange} />
      </form>,
    );
    const form = screen.getByTestId("form") as HTMLFormElement;
    const control = screen.getByRole("combobox", { name: "Range" });
    if (native) {
      act(() => {
        (control as HTMLSelectElement).value = "day";
        control.dispatchEvent(new Event("change", { bubbles: true }));
      });
    } else {
      await user.click(control);
      await user.click(within(await screen.findByRole("listbox")).getByRole("option", { name: "Today" }));
    }
    expect(new FormData(form).get("range")).toBe("day");
    onValueChange.mockClear();
    act(() => form.reset());
    expect(onValueChange).toHaveBeenCalledWith("week");
    expect(new FormData(form).get("range")).toBe("week");
    if (!native) expect(control.textContent).toContain("Last 7 days");
  });

  test.each([
    ["native", true],
    ["list", false],
  ])('the %s select drops an option whose value is "" and warns', async (_, native) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<Select label="Range" options={[{ value: "", label: "Any time" }, ...OPTIONS]} native={native} />);
    const control = screen.getByRole("combobox", { name: "Range" });
    if (native) {
      const labels = [...(control as HTMLSelectElement).options].map((o) => o.text);
      expect(labels).not.toContain("Any time");
      expect(labels).toContain("Today");
    } else {
      await user.click(control);
      const list = await screen.findByRole("listbox");
      expect(within(list).queryByRole("option", { name: "Any time" })).toBeNull();
      expect(within(list).getByRole("option", { name: "Today" })).toBeTruthy();
    }
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('value ""'));
    warn.mockRestore();
  });

  test("renders on the server and hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <div>
        <Select label="Range" options={OPTIONS} placeholder="Pick a range" />
        <Select label="Host" options={OPTIONS} defaultValue="week" native={false} />
      </div>,
    );
    unmount();
  });
});
