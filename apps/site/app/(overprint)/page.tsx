import { SiteChrome } from "../../components/site-chrome";
import { OverprintDashboard } from "../../screens/overprint-dashboard";
import source from "../../screens/overprint-dashboard.tsx?raw";
import { ScreenCode } from "../../screens/screen-code";

export default function OverprintPage() {
  return (
    <SiteChrome theme="overprint">
      <section className="site-screen" aria-labelledby="screen">
        <div>
          <h2 id="screen">A service dashboard, in Overprint</h2>
          <p className="site-sub">
            Status badges, counters, a live chart and a live log, straight from the package. Two inks keep the page calm, so the one red
            badge is the first thing you see. On the chart, the darker foot of each bar is where pink prints over blue: the queries that were blocked.
          </p>
        </div>
        <OverprintDashboard />
        <ScreenCode name="overprint-dashboard.tsx" source={source} />
      </section>
    </SiteChrome>
  );
}
