// Runs the reader's code, in the sealed frame (index.html). It trusts nothing it is given and holds nothing worth taking.
import { Component, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "../lib/styles";
import { GROUND } from "../lib/themes";
import type { Look } from "../play/link";
import { type FromSandbox, MOST_LOGS, type ToSandbox } from "../play/messages";
import { show } from "../play/show";

// This frame has no origin of its own to name, so the editor checks the window a message came from instead.
const say = (message: FromSandbox) => parent.postMessage(message, "*");

let failed = false;
function fail(error: unknown) {
  if (failed) return;
  failed = true;
  const { message = String(error), stack = "" } = (error ?? {}) as Partial<Error>;
  const line = /blob:[^\s)]*?:(\d+):\d+/.exec(stack)?.[1];
  say({ type: "error", message, line: line ? Number(line) : undefined });
}
addEventListener("error", (event) => fail(event.error ?? event.message));
addEventListener("reported", (event) => fail((event as CustomEvent).detail)); // index.html
addEventListener("unhandledrejection", (event) => fail(event.reason));

let logged = 0;
// What the code logs goes to the editor's console, and still to the browser's.
for (const [name, level] of [["log", "log"], ["info", "log"], ["debug", "log"], ["warn", "warn"], ["error", "error"]] as const) {
  const print = console[name].bind(console);
  console[name] = (...values: unknown[]) => {
    print(...values);
    if (logged++ < MOST_LOGS) say({ type: "log", level, text: values.map(show).join(" ") });
  };
}

// play/compile.ts puts a call to this in every loop. The clock starts at the first one and stops when the
// browser gets a turn, so it measures how long the page has been held, over however many loops.
const LIMIT = 1000;
let since = 0;
const turn = new MessageChannel();
turn.port1.onmessage = () => {
  since = 0;
};
Object.defineProperty(globalThis, "__loop", {
  value: () => {
    const now = performance.now();
    if (since === 0) {
      since = now;
      turn.port2.postMessage(null);
    } else if (now - since > LIMIT) {
      throw new RangeError("Stopped: a loop ran for more than a second");
    }
  },
});

function wear({ theme, dark }: Look) {
  const { dataset } = document.documentElement;
  const name = theme === "overprint" ? (dark ? "dark" : undefined) : theme;
  if (name) dataset.theme = name;
  else delete dataset.theme;
  if (dark && theme !== "overprint") dataset.scheme = "dark";
  else delete dataset.scheme;
  const ground = GROUND[theme];
  if (ground) document.body.dataset.rtGround = ground;
  else delete document.body.dataset.rtGround;
}

class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override componentDidCatch(error: unknown) {
    fail(error);
  }
  override componentDidMount() {
    if (!failed) say({ type: "ok" });
  }
  override render() {
    return this.state.broken ? null : this.props.children;
  }
}

async function run(code: string) {
  const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
  try {
    const { default: Example } = await import(url);
    if (typeof Example !== "function") throw new Error("The default export is not a component");
    // Guard reports the error; React would log it as well.
    createRoot(document.getElementById("root")!, { onCaughtError: () => {} }).render(createElement(Guard, null, createElement(Example)));
  } catch (error) {
    fail(error);
  } finally {
    URL.revokeObjectURL(url);
  }
}

addEventListener("message", (event: MessageEvent<ToSandbox>) => {
  if (event.source !== parent) return;
  wear(event.data.look);
  if (event.data.type === "run") void run(event.data.code);
});
say({ type: "ready" });
