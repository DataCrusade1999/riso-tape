// One interface over NVDA and VoiceOver, with everything the reader says recorded. Guidepup's own log
// keeps only the speech that follows its commands, and a toast speaks on its own.
import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { nvdaTest, voiceOverTest } from "@guidepup/playwright";

const mac = process.platform === "darwin";
const require = createRequire(import.meta.url);
const lib = (path: string) => require(join(dirname(require.resolve("@guidepup/guidepup")), path));

export interface Reader {
  /** Sends keys through the reader, as a person's keyboard would. */
  press(keys: string): Promise<void>;
  /** What was said since the last call. */
  heard(): string[];
}

let log: string[] = [];
const heard = (title: string) => () => {
  const said = log;
  log = [];
  const line = `${title}: ${JSON.stringify(said)}`;
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${line}\n`);
  return said;
};

if (!mac) {
  // Every message NVDA sends, with no gap between commands.
  const { NVDAClient } = lib("windows/NVDA/NVDAClient.js");
  const emit = NVDAClient.prototype.emit;
  NVDAClient.prototype.emit = function (event: string, ...args: unknown[]) {
    if (event === "speak" && args[0]) log.push(String(args[0]));
    return emit.call(this, event, ...args);
  };
}

const nvda = nvdaTest.extend<{ reader: Reader }>({
  reader: async ({ nvda, page }, run, info) => {
    await page.goto(STORY);
    await nvda.navigateToWebContent();
    log = [];
    await run({ press: (keys) => nvda.press(keys, { capture: false }), heard: heard(info.titlePath.slice(1).join(" > ")) });
  },
});

const voiceOver = voiceOverTest.extend<{ reader: Reader }>({
  reader: async ({ voiceOver, page }, run, info) => {
    await page.goto(STORY);
    await voiceOver.navigateToWebContent();
    // VoiceOver only tells its last phrase, so ask all the time. The same phrase twice in a row reads as one.
    const { lastSpokenPhrase } = lib("macOS/VoiceOver/lastSpokenPhrase.js");
    let last = await lastSpokenPhrase();
    let on = true;
    const polling = (async () => {
      while (on) {
        const phrase = await lastSpokenPhrase().catch(() => last);
        if (phrase && phrase !== last) log.push((last = phrase));
        await new Promise((done) => setTimeout(done, 50));
      }
    })();
    log = [];
    await run({ press: (keys) => voiceOver.press(keys, { capture: false }), heard: heard(info.titlePath.slice(1).join(" > ")) });
    on = false;
    await polling;
  },
});

const STORY = "/iframe.html?id=components-toast--flowing&viewMode=story";
export const test = (mac ? voiceOver : nvda) as typeof nvda;
