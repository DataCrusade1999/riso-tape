import { SiteChrome } from "../../../components/site-chrome";
import { GazetteResults } from "../../../screens/gazette-results";
import source from "../../../screens/gazette-results.tsx?raw";
import { Screen } from "../../../screens/screen";

export default function GazettePage() {
  return (
    <SiteChrome theme="gazette">
      <Screen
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
