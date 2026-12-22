import { SiteChrome } from "../../../components/site-chrome";
import { BandsLaunch } from "../../../screens/bands-launch";
import source from "../../../screens/bands-launch.tsx?raw";
import { Screen } from "../../../screens/screen";

export default function BandsPage() {
  return (
    <SiteChrome theme="bands">
      <Screen
        title="A launch page, in Bands"
        lead="A sign-up page for a made-up product: a call to action with its sticker, a field, status stickers and counters, all on the Aurora ground. Bands is loud on purpose, so the one thing to do is hard to miss."
        file="bands-launch.tsx"
        source={source}
      >
        <BandsLaunch />
      </Screen>
    </SiteChrome>
  );
}
