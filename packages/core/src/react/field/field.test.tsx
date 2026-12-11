// TextField and TextArea (plan 3.4, batch 3): ids, error wiring, required, loading,
// focusFirstInvalid, the validate-on-blur recipe, axe and SSR.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, type JSX, useState } from "react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { focusFirstInvalid } from "./focus-first-invalid";
import { TextArea } from "./text-area";
import { TextField } from "./text-field";

const describedTexts = (el: HTMLElement) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? `missing #${id}`);

describe("TextField", () => {
  test("the label names the input; no error block or aria-invalid without error", () => {
    render(<TextField label="Email" name="email" />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input.getAttribute("name")).toBe("email");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(input.hasAttribute("aria-describedby")).toBe(false);
    expect(document.querySelector(".rt-error")).toBeNull();
  });

  test("helper and error are linked by aria-describedby, after the caller's own ids", () => {
    render(
      <>
        <p id="extra">Extra</p>
        <TextField label="Email" helper="We never share it." error="Enter a full address, like name@example.com." aria-describedby="extra" />
      </>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(describedTexts(input)).toEqual(["Extra", "We never share it.", "Enter a full address, like name@example.com."]);
    expect(document.querySelector(".rt-error svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  test("required adds the word to the label, not just a glyph", () => {
    render(<TextField label="Name" required />);
    const input = screen.getByRole("textbox", { name: /^Name ?\(required\)$/ });
    expect(input.hasAttribute("required")).toBe(true);
  });

  test("loading sets aria-busy and draws the dither square", () => {
    render(<TextField label="Host" loading />);
    expect(screen.getByRole("textbox").getAttribute("aria-busy")).toBe("true");
    expect(document.querySelector(".rt-field__busy")?.getAttribute("aria-hidden")).toBe("true");
  });

  test("phone attributes and the caller's id pass through; className goes on the wrapper", () => {
    render(<TextField label="Code" id="code" inputMode="numeric" autoComplete="one-time-code" enterKeyHint="done" className="x" inputClassName="y" />);
    const input = screen.getByRole("textbox", { name: "Code" });
    expect(input.id).toBe("code");
    expect(input.getAttribute("inputmode")).toBe("numeric");
    expect(input.getAttribute("autocomplete")).toBe("one-time-code");
    expect(input.getAttribute("enterkeyhint")).toBe("done");
    expect(input.className).toBe("rt-field__input y");
    expect(input.closest(".rt-field")?.className).toBe("rt-field x");
  });
});

describe("TextArea", () => {
  test("same wiring as TextField", () => {
    render(<TextArea label="Notes" helper="Markdown works." error="Write at least one line." />);
    const area = screen.getByRole("textbox", { name: "Notes" });
    expect(area.tagName).toBe("TEXTAREA");
    expect(area.getAttribute("aria-invalid")).toBe("true");
    expect(describedTexts(area)).toEqual(["Markdown works.", "Write at least one line."]);
  });

  test("autoGrow sizes the textarea to its content and forwards the ref", async () => {
    const user = userEvent.setup();
    let ref: HTMLTextAreaElement | null = null;
    render(<TextArea label="Notes" autoGrow ref={(el) => { ref = el; }} />);
    const area = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement;
    expect(ref).toBe(area);
    Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => 120 });
    // 2px borders top and bottom: offsetHeight is 4px more than clientHeight.
    Object.defineProperty(area, "offsetHeight", { configurable: true, get: () => 104 });
    Object.defineProperty(area, "clientHeight", { configurable: true, get: () => 100 });
    await user.type(area, "a");
    expect(area.style.blockSize).toBe("124px");
  });

  test("autoGrow re-measures when the width changes", () => {
    let fire: () => void = () => {};
    const original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: () => void) { fire = cb; }
      observe() {}
      disconnect() {}
      unobserve() {}
    } as unknown as typeof ResizeObserver;
    try {
      render(<TextArea label="Notes" autoGrow />);
      const area = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement;
      let width = 300;
      Object.defineProperty(area, "clientWidth", { configurable: true, get: () => width });
      Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => (width < 300 ? 200 : 120) });
      fire();
      expect(area.style.blockSize).not.toBe("200px");
      width = 150;
      fire();
      expect(area.style.blockSize).toBe("200px");
    } finally {
      globalThis.ResizeObserver = original;
    }
  });
});

/** The validate-on-blur recipe from the docs: the error shows after blur or submit, never while typing. */
function Recipe(): JSX.Element {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const error = touched && !email.includes("@") ? "Enter a full address, like name@example.com." : undefined;
  const onSubmit: NonNullable<ComponentProps<"form">["onSubmit"]> = (e) => {
    e.preventDefault();
    setTouched(true);
    const form = e.currentTarget;
    queueMicrotask(() => focusFirstInvalid(form));
  };
  return (
    <form onSubmit={onSubmit} noValidate>
      <TextField label="Name" defaultValue="Ada" />
      <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)} error={error} />
      <button type="submit">Send</button>
    </form>
  );
}

describe("validate on blur", () => {
  test("no error while typing; error after blur; submit focuses the first invalid field", async () => {
    const user = userEvent.setup();
    render(<Recipe />);
    const email = screen.getByRole("textbox", { name: "Email" });
    await user.type(email, "ada");
    expect(email.hasAttribute("aria-invalid")).toBe(false);
    await user.tab();
    expect(email.getAttribute("aria-invalid")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Send" }));
    await new Promise((r) => setTimeout(r, 0));
    expect(document.activeElement).toBe(email);
  });

  test("focusFirstInvalid returns null when nothing is invalid", () => {
    const form = document.createElement("form");
    expect(focusFirstInvalid(form)).toBeNull();
  });
});

describe("accessibility", () => {
  test("axe clean in each state", async () => {
    const { container } = render(
      <div>
        <TextField label="Default" />
        <TextField label="Helper" helper="A hint." placeholder="name@example.com" />
        <TextField label="Error" error="Enter a full address, like name@example.com." />
        <TextField label="Disabled" disabled />
        <TextField label="Read only" readOnly defaultValue="fixed" />
        <TextField label="Loading" loading />
        <TextArea label="Area" helper="A hint." error="Write at least one line." />
      </div>,
    );
    await expectNoA11yViolations(container);
  });

  test("renders on the server and hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <div>
        <TextField label="Email" helper="Hint" error="Fix it." required />
        <TextArea label="Notes" autoGrow />
      </div>,
    );
    unmount();
  });
});
