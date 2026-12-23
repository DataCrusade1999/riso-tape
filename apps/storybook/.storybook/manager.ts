import { addons } from "storybook/manager-api";
import { themes } from "storybook/theming";

// Storybook is published at /storybook/ on the site, so its logo is the way back there, to the page of the
// theme that the reader has on the site (apps/site/lib/themes.ts).
const home = () => {
  try {
    const theme = localStorage.getItem("site-theme");
    return theme === "bands" || theme === "gazette" ? `/${theme}/` : "/";
  } catch {
    return "/";
  }
};
addons.setConfig({ theme: { ...themes.normal, brandTitle: "← Back to riso-tape", brandUrl: home(), brandTarget: "_self" } });
