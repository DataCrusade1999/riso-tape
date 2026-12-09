// A controllable matchMedia for jsdom, which has none. setMedia flips a query and notifies its
// listeners, so components that read media through useSyncExternalStore re-render.
type Listener = (event: MediaQueryListEvent) => void;

const state = new Map<string, boolean>();
const listeners = new Map<string, Set<Listener>>();

export function setMedia(query: string, matches: boolean): void {
  state.set(query, matches);
  for (const listener of listeners.get(query) ?? []) listener({ matches, media: query } as MediaQueryListEvent);
}

export function resetMedia(): void {
  state.clear();
  listeners.clear();
}

function subscribers(query: string): Set<Listener> {
  let set = listeners.get(query);
  if (!set) listeners.set(query, (set = new Set()));
  return set;
}

export function matchMedia(query: string): MediaQueryList {
  return {
    get matches() {
      return state.get(query) ?? false;
    },
    media: query,
    onchange: null,
    addEventListener: (_type: string, listener: Listener) => subscribers(query).add(listener),
    removeEventListener: (_type: string, listener: Listener) => subscribers(query).delete(listener),
    addListener: (listener: Listener) => subscribers(query).add(listener),
    removeListener: (listener: Listener) => subscribers(query).delete(listener),
    dispatchEvent: () => false,
  } as unknown as MediaQueryList;
}
