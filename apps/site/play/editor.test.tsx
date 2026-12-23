// @vitest-environment jsdom
import { EditorView } from "@codemirror/view";
import { act, render, screen } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import { expect, it } from "vitest";
import { Editor } from "./editor";

const view = () => EditorView.findFromDOM(screen.getByRole("textbox"))!;
const type = (insert: string) => view().dispatch({ changes: { from: view().state.doc.length, insert } });

function Page() {
  const [code, setCode] = useState("a");
  // A key that lands just after the page has drawn the one before it.
  useLayoutEffect(() => {
    if (code === "ab") type("c");
  }, [code]);
  return (
    <>
      <button type="button" onClick={() => setCode("other")}>Another example</button>
      <Editor loadKit={() => Promise.resolve(null)} tips={[]} value={code} onChange={setCode} onRun={() => {}} labelledBy="a" describedBy="b" />
    </>
  );
}

it("keeps a key pressed while the page draws the one before, and takes another example", async () => {
  render(<Page />);
  await act(async () => type("b"));
  expect(view().state.doc.toString()).toBe("abc");
  await act(async () => screen.getByRole("button").click());
  expect(view().state.doc.toString()).toBe("other");
});
