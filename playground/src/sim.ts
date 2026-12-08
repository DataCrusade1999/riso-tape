import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/** Read by the 3D reels every frame, so it is a plain mutable object. */
export interface SimShared {
  target: number
  paused: boolean
}

/** Deterministic linear congruential generator, so the demo is repeatable. */
export function lcg(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** The same generator with its seed readable, so a pure step can hand the seed on in the state. */
function stream(seed: number) {
  let s = seed >>> 0
  return {
    next: () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0
      return s / 4294967296
    },
    seed: () => s,
  }
}

export type QueryResult = 'Allowed' | 'Blocked' | 'Cached'

export interface LogRow {
  id: number
  time: string
  device: number
  domain: string
  result: QueryResult
}

/** One report from the VM. q is null for a missed report. */
export interface Bar {
  id: number
  time: string
  q: number | null
  b: number
}

export interface SimConfig {
  /** Seconds of simulated time per tick. */
  tickSeconds: number
  /** Ticks per report. */
  reportEvery: number
  intervalSeconds: number
  rowsPerTick: number
  /** Bars drawn: 40 on desktop, 24 on a phone. */
  shown: number
  /** Log rows drawn: 12 on desktop, 8 on a phone. */
  logRows: number
  /** Fixed Y scale of the chart. */
  yMax: number
}

export interface SimState {
  seed: number
  clock: number
  qps: number
  blockedP: number
  today: number
  blocked: number
  devices: number[]
  types: number[]
  blockedDomains: number[]
  bars: Bar[]
  rows: LogRow[]
  rowSeq: number
  /** Rows with an id above this one slide in. */
  baseSeq: number
  barSeq: number
  reports: number
  pulse: 0 | 1
  since: number
  paused: boolean
  pausedFor: number
  pausedAt: number
  missing: boolean
  tickInReport: number
  accQ: number
  accB: number
  elapsed: number
  summary: string
}

const ALLOWED: [string, number][] = [
  ['api.example.com', 10],
  ['cdn.example.net', 12],
  ['pool.ntp.example.org', 4],
  ['time.example.org', 3],
  ['updates.example.com', 5],
  ['dl.update.example.net', 4],
  ['static.example.net', 10],
  ['mail.example.com', 6],
  ['img.cdn.example.net', 9],
  ['fonts.cdn.example.com', 7],
  ['push.example.com', 6],
  ['auth.example.com', 5],
]
export const BLOCKED: [string, number][] = [
  ['telemetry.example.com', 26],
  ['ads.example.net', 24],
  ['tracker.example.org', 20],
  ['metrics.ads.example.net', 15],
  ['pixel.example.com', 10],
  ['beacon.example.net', 8],
  ['analytics.example.org', 6],
]
export const TYPES: [string, number][] = [
  ['A', 48],
  ['AAAA', 22],
  ['HTTPS', 17],
  ['PTR', 6],
  ['TXT', 4],
  ['SRV', 3],
]
export const DEVICE_COUNT = 4
const DEVICE_WEIGHTS = [40, 28, 20, 12]

const W_ALLOWED = ALLOWED.map((a) => a[1])
const W_BLOCKED = BLOCKED.map((a) => a[1])
const W_TYPES = TYPES.map((a) => a[1])
const sum = (w: number[]) => w.reduce((a, b) => a + b, 0)
const T_ALLOWED = sum(W_ALLOWED)
const T_BLOCKED = sum(W_BLOCKED)
const T_TYPES = sum(W_TYPES)
const T_DEVICES = sum(DEVICE_WEIGHTS)

function pick(weights: number[], total: number, x: number): number {
  let t = x * total
  for (let i = 0; i < weights.length; i++) {
    t -= weights[i]
    if (t < 0) return i
  }
  return weights.length - 1
}

const pad = (n: number) => (n < 10 ? '0' : '') + n

export function clockStr(c: number): string {
  const t = Math.floor(((c % 86400) + 86400) % 86400)
  return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`
}

export const MAX_BARS = 40
const INITIAL_TODAY = 48210
const INITIAL_BLOCKED = 5497
const MISSED_ODDS = 0.03
const END_OF_HISTORY = 14 * 3600 + 32 * 60 + 7

/** Reduced motion batches every 5 seconds. Otherwise 500 ms on desktop and 1000 ms on a phone. */
export function makeConfig(narrow: boolean, reduced: boolean): SimConfig {
  const tickSeconds = reduced ? 5 : narrow ? 1 : 0.5
  const reportEvery = reduced ? 1 : narrow ? 2 : 4
  const intervalSeconds = tickSeconds * reportEvery
  return {
    tickSeconds,
    reportEvery,
    intervalSeconds,
    rowsPerTick: reduced ? 5 : 1,
    shown: narrow ? 24 : MAX_BARS,
    logRows: narrow ? 8 : 12,
    yMax: 40 * intervalSeconds,
  }
}

function summarize(bars: Bar[], cfg: SimConfig): string {
  const win = bars.slice(-cfg.shown)
  const got = win.filter((b) => b.q !== null)
  if (got.length === 0) return 'No reports yet.'
  const qs = got.map((b) => b.q as number)
  const total = qs.reduce((a, b) => a + b, 0)
  const blocked = got.reduce((a, b) => a + b.b, 0)
  const share = total ? (blocked / total) * 100 : 0
  const missed = win.length - got.length
  return (
    `Queries per ${cfg.intervalSeconds} seconds over the last ${win.length} reports: latest ${qs[qs.length - 1]}, ` +
    `highest ${Math.max(...qs)}, lowest ${Math.min(...qs)}. Blocked share ${share.toFixed(1)}%.` +
    (missed ? ` ${missed} missed ${missed === 1 ? 'report' : 'reports'}.` : '')
  )
}

/** One tick of the simulation. Pure: the seed travels in the state, so the run is repeatable. */
export function step(s: SimState, cfg: SimConfig): SimState {
  const dt = cfg.tickSeconds
  if (s.paused) {
    return { ...s, clock: s.clock + dt, since: s.since + dt, pausedFor: s.pausedFor + dt }
  }

  const r = stream(s.seed)
  const clock = s.clock + dt
  let qps = s.qps
  let blockedP = s.blockedP
  let today = s.today
  let blocked = s.blocked
  let accQ = s.accQ
  let accB = s.accB
  let rowSeq = s.rowSeq
  const devices = s.devices.slice()
  const types = s.types.slice()
  const blockedDomains = s.blockedDomains.slice()
  const fresh: LogRow[] = []

  if (!s.missing) {
    qps = Math.max(4, Math.min(30, Math.round(qps + (r.next() - 0.5) * 10)))
    blockedP = Math.max(0.08, Math.min(0.17, blockedP + (r.next() - 0.5) * 0.03))
    const n = Math.round(qps * dt)
    for (let i = 0; i < n; i++) {
      let domain: string
      let result: QueryResult
      if (r.next() < blockedP) {
        const k = pick(W_BLOCKED, T_BLOCKED, r.next())
        domain = BLOCKED[k][0]
        result = 'Blocked'
        blockedDomains[k]++
        blocked++
        accB++
      } else {
        domain = ALLOWED[pick(W_ALLOWED, T_ALLOWED, r.next())][0]
        result = r.next() < 0.22 ? 'Cached' : 'Allowed'
      }
      const device = pick(DEVICE_WEIGHTS, T_DEVICES, r.next())
      devices[device]++
      types[pick(W_TYPES, T_TYPES, r.next())]++
      today++
      accQ++
      if (i >= n - cfg.rowsPerTick) {
        rowSeq++
        fresh.push({ id: rowSeq, time: clockStr(clock - ((n - 1 - i) * dt) / n), device: device + 1, domain, result })
      }
    }
  }

  const next: SimState = {
    ...s,
    clock,
    qps,
    blockedP,
    today,
    blocked,
    devices,
    types,
    blockedDomains,
    rows: fresh.length ? fresh.reverse().concat(s.rows).slice(0, 12) : s.rows,
    rowSeq,
    since: s.since + dt,
    elapsed: s.elapsed + dt,
    tickInReport: s.tickInReport + 1,
    accQ,
    accB,
  }

  if (next.tickInReport >= cfg.reportEvery) {
    const id = s.barSeq + 1
    next.bars = s.bars.concat({ id, time: clockStr(clock), q: s.missing ? null : accQ, b: s.missing ? 0 : accB }).slice(-MAX_BARS)
    next.barSeq = id
    next.tickInReport = 0
    next.accQ = 0
    next.accB = 0
    if (!s.missing) {
      next.reports = s.reports + 1
      next.pulse = s.pulse === 0 ? 1 : 0
      next.since = 0
    }
    // A report is never missed twice in a row, so Stale stays a result of the user's pause.
    next.missing = !s.missing && r.next() < MISSED_ODDS
  }

  if (Math.floor(next.elapsed / 30) > Math.floor(s.elapsed / 30)) next.summary = summarize(next.bars, cfg)
  next.seed = r.seed()
  return next
}

function split(weights: number[], total: number, of: number): number[] {
  return weights.map((w) => Math.round((of * w) / total))
}

export function createState(cfg: SimConfig): SimState {
  let s: SimState = {
    seed: 2027,
    clock: END_OF_HISTORY - MAX_BARS * cfg.intervalSeconds,
    qps: 12,
    blockedP: 0.12,
    today: INITIAL_TODAY,
    blocked: INITIAL_BLOCKED,
    devices: split(DEVICE_WEIGHTS, T_DEVICES, INITIAL_TODAY),
    types: split(W_TYPES, T_TYPES, INITIAL_TODAY),
    blockedDomains: split(W_BLOCKED, T_BLOCKED, INITIAL_BLOCKED),
    bars: [],
    rows: [],
    rowSeq: 0,
    baseSeq: 0,
    barSeq: 0,
    reports: 1,
    pulse: 0,
    since: 0,
    paused: false,
    pausedFor: 0,
    pausedAt: 0,
    missing: false,
    tickInReport: 0,
    accQ: 0,
    accB: 0,
    elapsed: 0,
    summary: '',
  }
  for (let i = 0; i < MAX_BARS * cfg.reportEvery; i++) s = step(s, cfg)
  return { ...s, baseSeq: s.rowSeq, elapsed: 0, summary: summarize(s.bars, cfg) }
}

/** One tick drives the counters, chart, log, breakdowns, heartbeat and the reels. */
export function useSim(narrow: boolean, reduced: boolean) {
  const cfg = useMemo(() => makeConfig(narrow, reduced), [narrow, reduced])
  const shared = useRef<SimShared>({ target: 12, paused: false })
  const [state, setState] = useState(() => createState(cfg))

  useEffect(() => {
    const id = window.setInterval(() => setState((s) => step(s, cfg)), cfg.tickSeconds * 1000)
    return () => window.clearInterval(id)
  }, [cfg])

  const toggle = useCallback(() => {
    setState((s) => ({ ...s, paused: !s.paused, pausedFor: 0, pausedAt: s.clock }))
  }, [])

  useEffect(() => {
    shared.current.target = state.qps
    shared.current.paused = state.paused
  }, [state.qps, state.paused])

  return { shared, state, toggle, cfg }
}
