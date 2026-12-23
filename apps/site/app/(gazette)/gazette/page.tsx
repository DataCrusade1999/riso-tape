import { SiteChrome } from "../../../components/site-chrome";
import { pageMeta } from "../../../lib/page-meta";
import { GazetteResults } from "../../../screens/gazette-results";
import source from "../../../screens/gazette-results.tsx?raw";
import { Screen } from "../../../screens/screen";

export const metadata = pageMeta({
  theme: "gazette",
  path: "/gazette/",
  title: "Gazette, the theme for dense public data · riso-tape",
  description: "riso-tape's theme for results, tables and maps: quiet chrome on a spearmint ground and eight data inks, shown on a results page.",
});

export default function GazettePage() {
  return (
    <SiteChrome theme="gazette">
      <Screen
        theme="gazette"
        title="A results page, in Gazette"
        lead="An election night for a made-up place: a status, counters, the seats against a majority, a table with a swatch and a word on every row, and a chart of the count. Dense, flat and framed, built to be read and compared."
        file="gazette-results.tsx"
        source={source}
      >
        <GazetteResults />
      </Screen>
    </SiteChrome>
  );
}
