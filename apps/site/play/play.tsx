"use client";
import { Button, CopyButton, Disclosure, SegmentedControl, Select, Switch } from "@datacrusade1999/riso-tape/react";
import { type CSSProperties, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { Text } from "../docs/text";
import type { SiteTheme } from "../lib/themes";
import { CodeError, compile } from "./compile";
import { Editor, type EditorHandle } from "./editor";
import type { Kit } from "./kit.mjs";
import { isOlder, type Look, readLink, writeLink } from "./link";
import { type Logged, MOST_LOGS, readMessage, type ToSandbox } from "./messages";
import { download, onNpm, projectFiles } from "./project";
import { findTips, type Tip } from "./tips";
import "./play.css";

export interface PlayExample {
  slug: string;
  name: string;
  code: string;
}

type Outcome = { kind: "none" | "running" | "ok" | "stopped" | "waiting" } | { kind: "error"; message: string; line?: number };

const LINES = {
  none: "Press Run to see your code.",
  waiting: "This code came with the link. Read it, then press Run.",
  running: "Running",
  ok: "It ran without errors.",
  stopped: "Stopped. Press Run to start again.",
};
const WIDTHS = ["fit", "390", "1120", "1440", "1920"];
const FROM_LINK = "#code"; // no example has a slug like this
const HEIGHT = 520;
const LEVEL = { log: "", warn: "Warning: ", error: "Error: " };

let kitAsked: Promise<Kit | null> | undefined;
/** Asks for it once. Without it the editor still works, with no suggestions or tips. */
const loadKit = () =>
  (kitAsked ??= fetch("/sandbox/kit.json").then(
    (answer): Promise<Kit> | null => (answer.ok ? answer.json() : null),
    () => null,
  ));

/**
 * The code editor (#354, board W6). The code runs only in a sealed frame (sandbox/), which is thrown
 * away on each run. Code from a link waits for the reader to press Run. Suggestions, tips and the console
 * are board W7 (#358). `version` is the riso-tape it runs, null in a build that doesn't know.
 */
export function Play({ examples, version }: { examples: PlayExample[]; version: string | null }) {
  const [chosen, setChosen] = useState(examples[0]!.slug);
  const [linked, setLinked] = useState<string | null>(null);
  const [code, setCode] = useState(examples[0]!.code);
  const [look, setLook] = useState<Look>({ theme: "overprint", dark: false });
  const [width, setWidth] = useState("fit");
  const [running, setRunning] = useState<{ id: number; code: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const [note, setNote] = useState("");
  const [logs, setLogs] = useState<Logged[]>([]);
  const [kit, setKit] = useState<Kit | null>(null);
  const [tips, setTips] = useState<Tip[]>([]);
  const editor = useRef<EditorHandle>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const started = useRef(0);

  useEffect(() => void loadKit().then(setKit, () => {}), []);
  // Once the typing rests.
  useEffect(() => {
    if (!kit) return;
    const timer = setTimeout(() => {
      const found = findTips(code, kit, look.theme);
      setTips((old) => (old.length + found.length === 0 ? old : found));
    }, 400);
    return () => clearTimeout(timer);
  }, [code, kit, look.theme]);

  function run(source: string) {
    setNote("");
    setLogs([]);
    try {
      const compiled = compile(source);
      setRunning((last) => ({ id: (last?.id ?? started.current) + 1, code: compiled }));
      setOutcome({ kind: "running" });
    } catch (error) {
      setRunning(null);
      setOutcome({ kind: "error", message: (error as Error).message, line: error instanceof CodeError ? error.line : undefined });
    }
  }
  function stop(kind: "stopped" | "waiting") {
    setRunning(null);
    if (kind === "waiting") setLogs([]);
    setOutcome({ kind });
  }
  function open(slug: string) {
    const example = examples.find((e) => e.slug === slug);
    setChosen(example ? slug : FROM_LINK);
    setNote("");
    const next = example?.code ?? linked ?? "";
    setCode(next);
    if (example) run(next);
    else stop("waiting");
  }

  // The address picks what opens: a code link, an example (#example=button) or the first example.
  const openAddress = useEffectEvent(async () => {
    const { hash } = window.location;
    const link = await readLink(hash);
    if (link) {
      setLinked(link.code);
      setChosen(FROM_LINK);
      setCode(link.code);
      setLook({ theme: link.theme, dark: link.dark });
      stop("waiting");
      setNote(version && link.version && isOlder(link.version, version) ? `This link was made with riso-tape ${link.version}. The editor runs ${version}, so it can look different.` : "");
      return;
    }
    const slug = new URLSearchParams(hash.slice(1)).get("example");
    open(examples.some((e) => e.slug === slug) ? slug! : examples[0]!.slug);
    if (hash.includes("code=")) setNote("That link is damaged, so here is the first example instead.");
  });
  useEffect(() => {
    // Later, only an address that names code: "Skip to content" changes it too, and must not undo work.
    const onHash = () => void (/[#&](code|example)=/.test(window.location.hash) && openAddress());
    void openAddress();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const send = useCallback((message: ToSandbox) => {
    // The frame has no origin of its own to name. It is ours, and the message holds nothing secret.
    frame.current?.contentWindow?.postMessage(message, "*");
  }, []);
  const onMessage = useEffectEvent((event: MessageEvent) => {
    if (!running || !frame.current || event.source !== frame.current.contentWindow) return;
    const message = readMessage(event.data);
    if (message?.type === "ready" && started.current !== running.id) {
      started.current = running.id;
      send({ type: "run", code: running.code, look });
    } else if (message?.type === "log") setLogs((all) => (all.length < MOST_LOGS ? [...all, message] : all));
    else if (message?.type === "ok") setOutcome({ kind: "ok" });
    else if (message?.type === "error") setOutcome({ kind: "error", message: message.message, line: message.line });
  });
  useEffect(() => {
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => send({ type: "look", look }), [look, send]);

  async function copyLink() {
    window.history.replaceState(null, "", await writeLink({ code, ...look, version: version ?? undefined }));
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNote("Link copied. It holds this code.");
    } catch {
      setNote("The link is in the address bar. It holds this code.");
    }
  }

  async function downloadProject() {
    try {
      const ready = version === null || (await onNpm(version));
      await download(projectFiles(code, look, ready ? version : null));
      setNote(`Downloaded. Unzip it, then run npm install and npm run dev.${ready ? "" : ` riso-tape ${version} was not found on npm, so the project takes the latest version there.`}`);
    } catch {
      setNote("The project could not be made. Try again.");
    }
  }

  const options = examples.map(({ slug, name }) => ({ value: slug, label: name }));
  return (
    <div className="play">
      <div className="play-tools">
        <Select
          className="play-tools__pick"
          label="Example"
          value={chosen}
          onValueChange={(slug) => slug !== chosen && open(slug)}
          options={linked === null ? options : [{ value: FROM_LINK, label: "From the link" }, ...options]}
        />
        <Button variant="primary" onClick={() => run(code)}>
          Run
        </Button>
        <Button disabled={!running} onClick={() => stop("stopped")}>
          Stop
        </Button>
        <Button onClick={() => open(chosen)}>
          Reset
        </Button>
        <Button onClick={() => void copyLink()}>
          Copy link
        </Button>
        <Button onClick={() => void downloadProject()}>
          Download project
        </Button>
        <p className="play-tools__note" role="status">
          {note}
        </p>
      </div>
      <div className="play-sides">
        <section className="play-side" aria-labelledby="play-file">
          <div className="play-bar play-bar--file">
            <h2 id="play-file">example.tsx</h2>
            <CopyButton text={code} aria-describedby="play-file" />
          </div>
          <Editor ref={editor} loadKit={loadKit} tips={tips} value={code} onChange={setCode} onRun={() => run(code)} labelledBy="play-file" describedBy="play-keys" />
          <p className="play-line" id="play-keys">
            Ctrl or Cmd + Enter runs it. Ctrl + Space suggests. Tab leaves the editor; Ctrl or Cmd + ] indents.
          </p>
          <div className="play-tips">
            {/* Always there, so a screen reader hears the count when it comes. */}
            <div role="status">{tips.length > 0 && <h3>{tips.length === 1 ? "1 tip" : `${tips.length} tips`}</h3>}</div>
            {tips.length > 0 && (
              <ul>
                {tips.map((tip) => (
                  <li key={`${tip.from} ${tip.text}`}>
                    <button type="button" onClick={() => editor.current?.goTo(tip.line)}>{`Line ${tip.line}`}</button>
                    <span>
                      <Text>{tip.text}</Text>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        <section className="play-side" aria-label="Preview">
          <div className="play-bar">
            <SegmentedControl
              label="Preview theme"
              labelHidden
              value={look.theme}
              onValueChange={(theme) => setLook({ ...look, theme: theme as SiteTheme })}
              options={[
                { value: "overprint", label: "Overprint" },
                { value: "bands", label: "Bands" },
                { value: "gazette", label: "Gazette" },
              ]}
            />
            <Switch label="Dark" checked={look.dark} onCheckedChange={(dark) => setLook({ ...look, dark })} />
            <SegmentedControl label="Preview width in pixels" labelHidden value={width} onValueChange={setWidth} options={WIDTHS.map((w) => ({ value: w, label: w === "fit" ? "Fit" : w }))} />
          </div>
          <Stage width={width === "fit" ? null : Number(width)}>
            {running && <iframe key={running.id} ref={frame} title="Your code, running" src="/sandbox/" sandbox="allow-scripts" />}
          </Stage>
          <div role="status" className="play-line play-line--state">
            {outcome.kind === "error" ? (
              <span className="play-error">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M8 1 15.5 15H.5Z" fill="currentColor" />
                </svg>
                <span>
                  <strong>{outcome.line ? `Error on line ${outcome.line}: ` : "Error: "}</strong>
                  {outcome.message}
                </span>
              </span>
            ) : (
              LINES[outcome.kind]
            )}
          </div>
          <Disclosure className="play-console" summary={`Console, ${logs.length === 0 ? "empty" : logs.length === 1 ? "1 line" : `${logs.length} lines`}`}>
            {logs.length === 0 ? (
              <p>What your code logs shows here.</p>
            ) : (
              // It scrolls, so a keyboard has to reach it.
              <ol tabIndex={0} aria-label="Console">
                {logs.map(({ level, text }, i) => (
                  <li key={i}>
                    {LEVEL[level] && <strong>{LEVEL[level]}</strong>}
                    {text}
                  </li>
                ))}
              </ol>
            )}
            {logs.length === MOST_LOGS && <p>{`Only the first ${MOST_LOGS} lines are kept.`}</p>}
          </Disclosure>
        </section>
      </div>
    </div>
  );
}

/** Holds the frame at a set width, drawn smaller when the page is narrower than that. */
function Stage({ width, children }: { width: number | null; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setRoom(entry!.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  const scale = width && room ? Math.min(1, room / width) : 1;
  const style = { "--w": width ? `${width}px` : "100%", "--h": `${HEIGHT / scale}px`, "--scale": scale } as CSSProperties;
  return (
    <>
      <div ref={box} className="play-stage" style={style}>
        {children}
      </div>
      {scale < 1 && <p className="play-line">{`${width} px wide, drawn at ${Math.round(scale * 100)}%.`}</p>}
    </>
  );
}
