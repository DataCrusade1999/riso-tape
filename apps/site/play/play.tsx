"use client";
import { Button, CopyButton, SegmentedControl, Select, Switch } from "@datacrusade1999/riso-tape/react";
import { type CSSProperties, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { SiteTheme } from "../lib/themes";
import { CodeError, compile } from "./compile";
import { Editor } from "./editor";
import { type Look, readLink, writeLink } from "./link";
import { readMessage, type ToSandbox } from "./messages";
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

/**
 * The code editor (#354, board W6). The code runs only in a sealed frame (sandbox/), which is thrown
 * away on each run. Code from a link waits for the reader to press Run.
 */
export function Play({ examples }: { examples: PlayExample[] }) {
  const [chosen, setChosen] = useState(examples[0]!.slug);
  const [linked, setLinked] = useState<string | null>(null);
  const [code, setCode] = useState(examples[0]!.code);
  const [look, setLook] = useState<Look>({ theme: "overprint", dark: false });
  const [width, setWidth] = useState("fit");
  const [running, setRunning] = useState<{ id: number; code: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const [note, setNote] = useState("");
  const frame = useRef<HTMLIFrameElement>(null);
  const started = useRef(0);

  function run(source: string) {
    setNote("");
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
    } else if (message?.type === "ok") setOutcome({ kind: "ok" });
    else if (message?.type === "error") setOutcome({ kind: "error", message: message.message, line: message.line });
  });
  useEffect(() => {
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => send({ type: "look", look }), [look, send]);

  async function copyLink() {
    window.history.replaceState(null, "", await writeLink({ code, ...look }));
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNote("Link copied. It holds this code.");
    } catch {
      setNote("The link is in the address bar. It holds this code.");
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
          <Editor value={code} onChange={setCode} onRun={() => run(code)} labelledBy="play-file" describedBy="play-keys" />
          <p className="play-line" id="play-keys">
            Ctrl or Cmd + Enter runs it. Tab leaves the editor; Ctrl or Cmd + ] indents.
          </p>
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
