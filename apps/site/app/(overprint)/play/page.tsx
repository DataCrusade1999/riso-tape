import { Page } from "@datacrusade1999/riso-tape/react";
import { SiteFrame } from "../../../components/site-chrome";
import { COMPONENTS } from "../../../docs/components";
import { EXAMPLES } from "../../../docs/examples";
import { version } from "../../../lib/release";
import { pageMeta } from "../../../lib/page-meta";
import { Play } from "../../../play/play";
import print3d from "../../../play/print-3d.tsx?raw";
import starter from "../../../play/starter.tsx?raw";

export const metadata = pageMeta({ path: "/play/", title: "Editor · riso-tape", description: "Write riso-tape code and see it run, in three themes, light and dark. Share it as a link." });

const examples = [{ slug: "start", name: "Start here", code: starter }, ...COMPONENTS.map(({ slug, name }) => ({ slug, name, code: EXAMPLES[slug]!.source })), { slug: "3d", name: "3D", code: print3d }];

export default function PlayPage() {
  return (
    <SiteFrame current="editor">
      {/* The code in the sandbox's frame can't send it to another site. The rest of its limits are in sandbox/index.html and vercel.json. */}
      <meta httpEquiv="Content-Security-Policy" content="frame-src 'self'" />
      <Page as="main" id="main">
        <div className="play-main">
          <div className="play-head">
            <h1>Editor</h1>
            <p>Change the code, press Run, and see it. Theme and Dark, at the top, change the preview too. Your code stays in this tab: a link holds the code itself, and Download project gives you all of it to keep.</p>
          </div>
          <noscript>The editor needs JavaScript.</noscript>
          <Play examples={examples} version={version} />
        </div>
      </Page>
    </SiteFrame>
  );
}
