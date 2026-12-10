import { defineMain } from "@storybook/react-vite/node";

// The reference app for riso-tape's React components (docs/plans/react-components.md, section 6).
// Stories and their MDX docs pages live in stories/ and import the built package, as a
// consumer would (docs/components.md, section 6). templates/ is not indexed.
export default defineMain({
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
});
