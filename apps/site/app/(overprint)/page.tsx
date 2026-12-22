import { SiteChrome } from "../../components/site-chrome";
import { OverprintDashboard } from "../../screens/overprint-dashboard";
import source from "../../screens/overprint-dashboard.tsx?raw";
import { Screen } from "../../screens/screen";

export default function OverprintPage() {
  return (
    <SiteChrome theme="overprint">
      <Screen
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
