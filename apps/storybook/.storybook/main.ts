import { defineMain } from "@storybook/react-vite/node";
import remarkGfm from "remark-gfm";

// The reference app for riso-tape's React components (docs/plans/react-components.md, section 6).
// Stories and their MDX docs pages live in stories/ and import the built package, as a
// consumer would (docs/components.md, section 6). templates/ is not indexed.
export default defineMain({
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.@(ts|tsx)"],
  addons: [
    "@storybook/addon-a11y",
    // MDX reads no Markdown tables without it (#371).
    { name: "@storybook/addon-docs", options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } } },
  ],
});
