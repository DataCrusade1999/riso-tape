import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChartPoint, LogRow } from '../../packages/core/dist/react/index.js'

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

export interface SimConfig {
  /** Seconds of simulated time per tick. */
  tickSeconds: number
  /** Ticks per report. */
  reportEvery: number
  intervalSeconds: number
  rowsPerTick: number
  /** Fixed Y scale of the chart. */
  yMax: number
}

export interface SimState {
  seed: number
  qps: number
  blockedP: number
  today: number
  blocked: number
  devices: number[]
  types: number[]
  blockedDomains: number[]
  /** One per report, newest last. A missed report has no value. */
  points: ChartPoint[]
  /** Newest first. */
  rows: LogRow[]
  rowSeq: number
  reports: number
  lastReportAt: number
  paused: boolean
  pausedAt: number
  missing: boolean
  tickInReport: number
  accQ: number
  accB: number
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
export const DEVICES = ['Laptop', 'Phone', 'Tablet', 'TV']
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

const MAX_POINTS = 40
const MAX_ROWS = 12
const INITIAL_TODAY = 48210
const INITIAL_BLOCKED = 5497
const MISSED_ODDS = 0.03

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
    yMax: 40 * intervalSeconds,
  }
}

/** One tick, at `now` (ms). Pure: the seed travels in the state, so the run is repeatable. */
export function step(s: SimState, cfg: SimConfig, now: number): SimState {
  if (s.paused) return s

  const dt = cfg.tickSeconds
  const r = stream(s.seed)
  let { qps, blockedP, today, blocked, accQ, accB, rowSeq } = s
  const devices = s.devices.slice()
  const types = s.types.slice()
  const blockedDomains = s.blockedDomains.slice()
  const fresh: LogRow[] = []

  if (!s.missing) {
    qps = Math.max(4, Math.min(30, Math.round(qps + (r.next() - 0.5) * 10)))
    blockedP = Math.max(0.08, Math.min(0.17, blockedP + (r.next() - 0.5) * 0.03))
    const n = Math.round(qps * dt)
    for (let i = 0; i < n; i++) {
      let subject: string
      let result: LogRow['result']
      if (r.next() < blockedP) {
        const k = pick(W_BLOCKED, T_BLOCKED, r.next())
        subject = BLOCKED[k][0]
        result = 'blocked'
        blockedDomains[k]++
        blocked++
        accB++
      } else {
        subject = ALLOWED[pick(W_ALLOWED, T_ALLOWED, r.next())][0]
        result = r.next() < 0.22 ? 'cached' : 'allowed'
      }
      const device = pick(DEVICE_WEIGHTS, T_DEVICES, r.next())
      devices[device]++
      types[pick(W_TYPES, T_TYPES, r.next())]++
      today++
      accQ++
      if (i >= n - cfg.rowsPerTick) {
        rowSeq++
        fresh.push({ id: `query-${rowSeq}`, at: now - ((n - 1 - i) * dt * 1000) / n, source: DEVICES[device], subject, result })
      }
    }
  }

  const next: SimState = {
    ...s,
    qps,
    blockedP,
    today,
    blocked,
    devices,
    types,
    blockedDomains,
    rows: fresh.length ? fresh.reverse().concat(s.rows).slice(0, MAX_ROWS) : s.rows,
    rowSeq,
    tickInReport: s.tickInReport + 1,
    accQ,
    accB,
  }

  if (next.tickInReport >= cfg.reportEvery) {
    const point: ChartPoint = s.missing ? { at: now, value: null } : { at: now, value: accQ, share: accQ ? accB / accQ : 0 }
    next.points = s.points.concat(point).slice(-MAX_POINTS)
    next.tickInReport = 0
    next.accQ = 0
    next.accB = 0
    if (!s.missing) {
      next.reports = s.reports + 1
      next.lastReportAt = now
    }
    // A report is never missed twice in a row, so the panel never turns stale by itself.
    next.missing = !s.missing && r.next() < MISSED_ODDS
  }

  next.seed = r.seed()
  return next
}

function split(weights: number[], total: number, of: number): number[] {
  return weights.map((w) => Math.round((of * w) / total))
}

export function createState(cfg: SimConfig, now: number): SimState {
  let s: SimState = {
    seed: 2027,
    qps: 12,
    blockedP: 0.12,
    today: INITIAL_TODAY,
    blocked: INITIAL_BLOCKED,
    devices: split(DEVICE_WEIGHTS, T_DEVICES, INITIAL_TODAY),
    types: split(W_TYPES, T_TYPES, INITIAL_TODAY),
    blockedDomains: split(W_BLOCKED, T_BLOCKED, INITIAL_BLOCKED),
    points: [],
    rows: [],
    rowSeq: 0,
    reports: 0,
    lastReportAt: now,
    paused: false,
    pausedAt: now,
    missing: false,
    tickInReport: 0,
    accQ: 0,
    accB: 0,
  }
  const ticks = MAX_POINTS * cfg.reportEvery
  for (let i = 1; i <= ticks; i++) s = step(s, cfg, now - (ticks - i) * cfg.tickSeconds * 1000)
  return s
}

/** One tick drives the counters, chart, log, breakdowns, heartbeat and the reels. */
export function useSim(narrow: boolean, reduced: boolean) {
  const cfg = useMemo(() => makeConfig(narrow, reduced), [narrow, reduced])
  const shared = useRef<SimShared>({ target: 12, paused: false })
  const [state, setState] = useState(() => createState(cfg, Date.now()))

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now()
      setState((s) => step(s, cfg, now))
    }, cfg.tickSeconds * 1000)
    return () => window.clearInterval(id)
  }, [cfg])

  const setPaused = useCallback((paused: boolean) => {
    const now = Date.now()
    setState((s) => ({ ...s, paused, pausedAt: now }))
  }, [])

  useEffect(() => {
    shared.current.target = state.qps
    shared.current.paused = state.paused
  }, [state.qps, state.paused])

  return { shared, state, setPaused, cfg }
}
