import { defineMain } from "@storybook/react-vite/node";

// The reference app for riso-tape's React components (docs/plans/react-components.md, section 6).
// Stories live in stories/ for now; component stories move next to their components from batch 1.
export default defineMain({
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
});
