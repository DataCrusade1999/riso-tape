import { addons } from "storybook/manager-api";
import { themes } from "storybook/theming";

// Storybook is published at /storybook/ on the site, so its logo is the way back there.
addons.setConfig({ theme: { ...themes.normal, brandTitle: "← Back to riso-tape", brandUrl: "/", brandTarget: "_self" } });
