import { SiteChrome } from "../../components/site-chrome";
import { SITE, pageMeta } from "../../lib/page-meta";
import { OverprintDashboard } from "../../screens/overprint-dashboard";
import source from "../../screens/overprint-dashboard.tsx?raw";
import { Screen } from "../../screens/screen";

const description = "React components, tokens and grounds that look printed: two inks, hard shadows, dots instead of blur. Three themes, each with a dark form.";

export const metadata = pageMeta({ path: "/", title: "riso-tape: a design system that prints like a risograph", description });

// What search engines read about the project (schema.org).
const about = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: "riso-tape",
  description,
  url: `${SITE}/`,
  codeRepository: "https://github.com/DataCrusade1999/riso-tape",
  license: "https://opensource.org/license/mit",
  programmingLanguage: "TypeScript",
  runtimePlatform: "React",
};

export default function OverprintPage() {
  return (
    <SiteChrome theme="overprint">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about) }} />
      <Screen
        theme="overprint"
        title="A service dashboard, in Overprint"
        lead="Status badges, counters, a live chart and a live log, straight from the package. Two inks keep the page calm, so the one red badge is the first thing you see. On the chart, the darker foot of each bar is where pink prints over blue: the queries that were blocked."
        file="overprint-dashboard.tsx"
        source={source}
      >
        <OverprintDashboard />
      </Screen>
    </SiteChrome>
  );
}
