import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ThemeLayout } from "../lib/theme-layout";

it.each([
  ["overprint", "<body>"],
  ["bands", '<body data-rt-ground="aurora">'],
  ["gazette", '<body data-rt-ground="gazette">'],
] as const)("puts %s on its own page ground", (theme, body) => {
  expect(renderToStaticMarkup(<ThemeLayout theme={theme}>x</ThemeLayout>)).toContain(body);
});
