// Renders on the "server" with renderToString, then hydrates the same markup with hydrateRoot
// and fails on any hydration error or console.error (docs/plans/react-components.md, "SSR").
// Pass a different client element only to prove a mismatch is caught.
import { act } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, vi } from "vitest";

export async function expectCleanHydration(
  server: ReactElement,
  client: ReactElement = server,
): Promise<{ container: HTMLElement; html: string; unmount: () => void }> {
  const html = renderToString(server);
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);

  const errors: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
  let root: Root | undefined;
  try {
    await act(async () => {
      root = hydrateRoot(container, client, {
        onRecoverableError: (error) => errors.push(String(error)),
      });
    });
  } finally {
    spy.mockRestore();
  }

  const unmount = () => {
    act(() => root?.unmount());
    container.remove();
  };
  if (errors.length) unmount();
  expect(errors, `hydration reported errors:\n${errors.join("\n")}`).toEqual([]);
  return { container, html, unmount };
}
