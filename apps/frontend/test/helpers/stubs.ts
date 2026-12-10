// Minimal browser stubs for plain-Node tests. Install them BEFORE importing the module under test.

export class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  getItem(key: string) {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
}

type Listener = (event: { type: string }) => void;

export type WindowStub = {
  localStorage: MemoryStorage;
  sessionStorage: MemoryStorage;
  location: { origin: string; protocol: string };
  events: string[];
  reducedMotion: boolean;
  timers: Map<number, { fn: () => void; ms: number }>;
  dispatchEvent: (event: { type: string }) => boolean;
  addEventListener: (type: string, fn: Listener) => void;
  matchMedia: (query: string) => { matches: boolean; media: string };
  setTimeout: (fn: () => void, ms?: number) => number;
  clearTimeout: (id: number) => void;
  setInterval: (fn: () => void, ms?: number) => number;
  clearInterval: (id: number) => void;
};

/** Installs `window`, `localStorage` and `sessionStorage` on globalThis and returns the window. */
export function installWindow(): WindowStub {
  let nextTimer = 1;
  const listeners = new Map<string, Listener[]>();
  const win: WindowStub = {
    localStorage: new MemoryStorage(),
    sessionStorage: new MemoryStorage(),
    location: { origin: 'https://site.test', protocol: 'https:' },
    events: [],
    reducedMotion: false,
    timers: new Map(),
    dispatchEvent(event) {
      win.events.push(event.type);
      (listeners.get(event.type) ?? []).forEach((fn) => fn(event));
      return true;
    },
    addEventListener(type, fn) {
      listeners.set(type, [...(listeners.get(type) ?? []), fn]);
    },
    matchMedia(query) {
      return { matches: win.reducedMotion, media: query };
    },
    setTimeout(fn, ms = 0) {
      const id = nextTimer++;
      win.timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      win.timers.delete(id);
    },
    setInterval(fn, ms = 0) {
      const id = nextTimer++;
      win.timers.set(id, { fn, ms });
      return id;
    },
    clearInterval(id) {
      win.timers.delete(id);
    },
  };
  const g = globalThis as Record<string, unknown>;
  g.window = win;
  g.localStorage = win.localStorage;
  g.sessionStorage = win.sessionStorage;
  if (!('Event' in g)) g.Event = class { constructor(public type: string) {} };
  return win;
}

export type FetchCall = { url: string; init: RequestInit };

/** Replaces global fetch with a queue of canned responses and records each call. */
export function mockFetch() {
  const calls: FetchCall[] = [];
  const queue: Array<{ status: number; body: unknown }> = [];
  globalThis.fetch = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    const next = queue.shift() ?? { status: 200, body: { data: null } };
    return {
      ok: next.status >= 200 && next.status < 300,
      status: next.status,
      json: async () => {
        if (next.body === undefined) throw new SyntaxError('no body');
        return next.body;
      },
    } as Response;
  }) as typeof fetch;
  return {
    calls,
    reply(body: unknown, status = 200) {
      queue.push({ status, body });
    },
  };
}
