import { definePreview } from "@storybook/react-vite";
import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
// Order matters: the layer statement first, then the files a consumer imports, in their order.
import "./layers.css";
import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";
import "@datacrusade1999/riso-tape/css/fonts/sixtyfour.css";
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/css/page.css";
import "@datacrusade1999/riso-tape/css/grounds.css";
import "@datacrusade1999/riso-tape/react/styles.css";
import "./preview.css";

// Every riso-tape ground (DESIGN.md 2.11, the Bands grounds in 13.2 and the Gazette grounds in 14.2). custom-light and custom-dark need a
// site colour, so they are left out.
const GROUNDS = [
  "paper", "sunk", "wash-blue", "wash-pink", "sky", "pink", "blue", "overprint",
  "screen-blue", "screen-pink", "screen-double", "screen-coarse",
  "aurora", "lilac-pop", "tangerine", "ultraviolet", "holo", "stripes",
  "gazette", "split-fountain",
];
const WIDTHS = [390, 900, 1120, 1280, 1440, 1680, 1920];

// "bands-dark" is data-theme="bands" with data-scheme="dark"; Overprint's dark form is a theme of its own.
const themeOf = (value: string) => /^(dark|bands|gazette)(?:-(dark))?$/.exec(value)?.slice(1) ?? [];

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  globalTypes: {
    theme: {
      description: 'Theme (data-theme on <html>): Overprint, the default, Bands (DESIGN.md 13) or Gazette (DESIGN.md 14), each with its dark form (2.2, 13.6, 14.10)',
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "overprint", title: "Overprint" },
          { value: "dark", title: "Overprint, dark" },
          { value: "bands", title: "Bands" },
          { value: "bands-dark", title: "Bands, dark" },
          { value: "gazette", title: "Gazette" },
          { value: "gazette-dark", title: "Gazette, dark" },
        ],
        dynamicTitle: true,
      },
    },
    ground: {
      description: "Section ground (data-rt-ground)",
      toolbar: {
        title: "Ground",
        icon: "paintbrush",
        items: [{ value: "none", title: "No ground (page default)" }, ...GROUNDS.map((g) => ({ value: g, title: g }))],
        dynamicTitle: true,
      },
    },
    motion: {
      description: 'Reduced motion through [data-reduce-motion="true"] on <html>',
      toolbar: {
        title: "Motion",
        icon: "play",
        items: [
          { value: "full", title: "Full motion" },
          { value: "reduce", title: "Reduced motion" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "overprint", ground: "none", motion: "full" },
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: Object.fromEntries(
        WIDTHS.map((w) => [`w${w}`, { name: `${w}px`, styles: { width: `${w}px`, height: "900px" }, type: w < 600 ? "mobile" : "desktop" }]),
      ),
    },
  },
  decorators: [
    (Story, { globals, userGlobals, viewMode }) => {
      const root = document.documentElement;
      // A docs page renders many stories at once, so <html> follows the toolbar there and a story with a theme of its own wears it on its wrapper.
      const docs = viewMode === "docs";
      const [theme, scheme] = themeOf(docs ? userGlobals.theme : globals.theme);
      if (theme) root.setAttribute("data-theme", theme);
      else root.removeAttribute("data-theme");
      if (scheme) root.setAttribute("data-scheme", scheme);
      else root.removeAttribute("data-scheme");
      if (globals.motion === "reduce") root.setAttribute("data-reduce-motion", "true");
      else root.removeAttribute("data-reduce-motion");
      const [own, ownScheme] = themeOf(globals.theme);
      const wrapper = docs && globals.theme !== userGlobals.theme ? { "data-theme": own ?? "light", "data-scheme": ownScheme } : {};
      return (
        <div className="sb-ground" data-rt-ground={globals.ground && globals.ground !== "none" ? globals.ground : undefined} {...wrapper}>
          <Story />
        </div>
      );
    },
  ],
});
