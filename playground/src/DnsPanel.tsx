import { useState, type KeyboardEvent } from 'react'
import { BLOCKED, DEVICE_COUNT, TYPES, clockStr, type Bar, type LogRow, type SimConfig, type SimState } from './sim'
import ReelsFallback from './fallbacks/ReelsFallback'

interface Props {
  state: SimState
  cfg: SimConfig
  paused: boolean
  onToggle: () => void
  reelsSlotRef: (el: HTMLDivElement | null) => void
  reelsReady: boolean
}

const fmt = (n: number) => n.toLocaleString('en-IN')

function StatusBadge({ paused }: { paused: boolean }) {
  return (
    <span role="status" className={paused ? 'badge badge-paused' : 'badge badge-live'}>
      {paused && (
        <svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14">
          <path d="M2 1v12M10 1v12" stroke="currentColor" strokeWidth="4" />
        </svg>
      )}
      {paused ? 'Paused' : 'Live'}
    </span>
  )
}

function Heartbeat({ state }: { state: SimState }) {
  const n = Math.floor(state.since)
  return (
    <div className="hb">
      <span className={state.paused ? 'hb-dot hb-off' : `hb-dot hb-p${state.pulse}`} aria-hidden="true" />
      <StatusBadge paused={state.paused} />
      <span className="hb-since">
        <span className="since-long">Last report {n}s ago</span>
        <span className="since-short">{n}s ago</span>
      </span>
    </div>
  )
}

function shareOf(b: Bar): string {
  return b.q ? ((b.b / b.q) * 100).toFixed(1) : '0.0'
}

function LiveChart({ state, cfg }: { state: SimState; cfg: SimConfig }) {
  const [sel, setSel] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const win = state.bars.slice(-cfg.shown)
  const pick = sel !== null && sel < win.length ? win[sel] : null

  let readout: string
  if (pick) {
    readout = pick.q === null ? `${pick.time}: no report.` : `${pick.time}: ${pick.q} queries, ${pick.b} blocked (${shareOf(pick)}%).`
  } else if (state.paused) {
    readout = `Paused since ${clockStr(state.pausedAt)}.`
  } else {
    const last = [...win].reverse().find((b) => b.q !== null)
    readout = last ? `Latest report ${last.time}: ${last.q} queries, ${last.b} blocked (${shareOf(last)}%).` : 'No reports yet.'
  }

  const onKey = (e: KeyboardEvent) => {
    const last = win.length - 1
    const at = sel ?? last
    let to = -1
    if (e.key === 'ArrowLeft') to = Math.max(0, at - 1)
    else if (e.key === 'ArrowRight') to = Math.min(last, at + 1)
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = last
    if (to < 0) return
    e.preventDefault()
    setSel(to)
  }

  return (
    <section className="panel chart" aria-labelledby="chart-h">
      <h3 id="chart-h">Queries per {cfg.intervalSeconds} seconds</h3>
      <ul className="legend">
        <li>
          <span className="sw sw-blue" aria-hidden="true" />
          Answered
        </li>
        <li>
          <span className="sw sw-blue" aria-hidden="true">
            <span className="sw-ink" />
          </span>
          Blocked share, printed pink over blue
        </li>
      </ul>
      <p id="chart-summary" className="summary">
        {state.summary}
      </p>

      {table ? (
        <div className="tablewrap" id="chart-body" tabIndex={0} role="region" aria-label="Queries per report, newest first">
          <table>
            <caption className="sr-only">Queries per {cfg.intervalSeconds} seconds, newest first</caption>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col" className="num">Queries</th>
                <th scope="col" className="num">Blocked</th>
                <th scope="col" className="num">Share</th>
              </tr>
            </thead>
            <tbody>
              {[...win].reverse().map((b) => (
                <tr key={b.id}>
                  <th scope="row">{b.time}</th>
                  {b.q === null ? (
                    <td colSpan={3}>No report</td>
                  ) : (
                    <>
                      <td className="num">{b.q}</td>
                      <td className="num">{b.b}</td>
                      <td className="num">{shareOf(b)}%</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="frame" id="chart-body">
          <div className="yaxis" aria-hidden="true">
            <span style={{ top: 0 }}>{cfg.yMax}</span>
            <span style={{ top: '50%' }}>{cfg.yMax / 2}</span>
            <span style={{ bottom: 0 }}>0</span>
          </div>
          <div
            className="plot"
            role="group"
            tabIndex={0}
            aria-labelledby="chart-summary"
            aria-describedby="chart-readout"
            onKeyDown={onKey}
            onFocus={() => setSel((s) => s ?? win.length - 1)}
            onBlur={() => setSel(null)}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setSel(null)
            }}
          >
            {win.map((b, i) => (
              <div
                key={b.id}
                className="col"
                aria-hidden="true"
                data-sel={sel === i}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setSel(i)
                }}
                onClick={() => setSel(i)}
              >
                {b.q === null ? (
                  <div className="bar bar-ghost" />
                ) : (
                  <div className="bar" style={{ height: `${Math.min(100, (b.q / cfg.yMax) * 100)}%` }}>
                    {b.b > 0 && <div className="ink" style={{ height: `${(b.b / b.q) * 100}%` }} />}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="xaxis" aria-hidden="true">
            <span>Older</span>
            <span>Newest</span>
          </div>
        </div>
      )}

      <div className="chart-foot">
        <p id="chart-readout" className="readout">
          {table ? '' : readout}
        </p>
        <button type="button" className="textbtn" aria-expanded={table} aria-controls="chart-body" onClick={() => setTable((t) => !t)}>
          {table ? 'Show as chart' : 'Show as table'}
        </button>
      </div>
    </section>
  )
}

function Chip({ result }: { result: LogRow['result'] }) {
  return (
    <span className={`res res-${result.toLowerCase()}`}>
      {result === 'Blocked' && (
        <span className="mark" aria-hidden="true">
          <span />
        </span>
      )}
      {result}
    </span>
  )
}

function LiveLog({ state, cfg }: { state: SimState; cfg: SimConfig }) {
  const rows = state.rows.slice(0, cfg.logRows)
  return (
    <section className="panel log" aria-labelledby="log-h">
      <h3 id="log-h">Query log</h3>
      <div className="log-box" role="log" aria-live="off" aria-label="Simulated query log, newest first">
        <ul>
          {rows.map((r) => (
            <li key={r.id} className={r.id > state.baseSeq ? 'row row-new' : 'row'}>
              <span className="r-time">{r.time}</span>
              <span className="r-dev">[DEVICE {r.device}]</span>
              <span className="r-dom">{r.domain}</span>
              <Chip result={r.result} />
            </li>
          ))}
        </ul>
      </div>
      <p className="note">Newest queries appear at the top. The list keeps the last {cfg.logRows}.</p>
    </section>
  )
}

function TopBlocked({ counts }: { counts: number[] }) {
  const top = BLOCKED.map(([domain], i) => ({ domain, count: counts[i] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
  const max = top[0].count || 1
  return (
    <section className="panel box" aria-labelledby="top-h">
      <h3 id="top-h">Top blocked domains</h3>
      <ol className="rank">
        {top.map((d, i) => (
          <li key={d.domain}>
            <span className="rk-n">{i + 1}</span>
            <span className="rk-dom">{d.domain}</span>
            <span className="rk-cnt">{fmt(d.count)}</span>
            <span className="gauge" aria-hidden="true">
              <span style={{ width: `${(d.count / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Breakdown({ id, title, items }: { id: string; title: string; items: { label: string; count: number }[] }) {
  const total = items.reduce((a, b) => a + b.count, 0) || 1
  return (
    <section className="panel box" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      <ul className="dm">
        {items.map((it) => {
          const p = (it.count / total) * 100
          return (
            <li key={it.label}>
              <span className="dm-label">{it.label}</span>
              <span className="dm-bar" aria-hidden="true">
                <span style={{ width: `${p}%` }} />
              </span>
              <span className="dm-pct">{p.toFixed(0)}%</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function DnsPanel({ state, cfg, paused, onToggle, reelsSlotRef, reelsReady }: Props) {
  const pct = state.today ? (state.blocked / state.today) * 100 : 0
  const stale = state.paused && state.pausedFor > 10
  const devices = Array.from({ length: DEVICE_COUNT }, (_, i) => ({ label: `[DEVICE ${i + 1}]`, count: state.devices[i] }))
  const types = TYPES.map(([label], i) => ({ label, count: state.types[i] }))

  return (
    <div className="dns-card">
      <div className="strip">
        <div className="slot slot-reels" ref={reelsSlotRef} aria-hidden="true" data-ready={reelsReady}>
          <ReelsFallback />
        </div>
        <div className="strip-main">
          <Heartbeat state={state} />
          <dl className="counters">
            <div>
              <dt>Queries/s</dt>
              <dd>{state.qps}</dd>
            </div>
            <div>
              <dt>Queries today</dt>
              <dd>{fmt(state.today)}</dd>
            </div>
            <div>
              <dt>Blocked</dt>
              <dd>{pct.toFixed(1)}%</dd>
            </div>
          </dl>
        </div>
        <button type="button" className="press btn" onClick={onToggle}>
          {paused ? 'Resume' : 'Pause'}
        </button>
      </div>

      {stale && (
        <div role="status" className="stale">
          <div className="stale-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#1d2340" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 3L26 24H2z" />
              <path d="M14 11v6M14 21v.5" />
            </svg>
          </div>
          <p>Reports have stopped, so the numbers below are old. Press Resume to start them again.</p>
        </div>
      )}

      <div className="dash">
        <LiveChart state={state} cfg={cfg} />
        <LiveLog state={state} cfg={cfg} />
      </div>

      <div className="dash-low">
        <TopBlocked counts={state.blockedDomains} />
        <Breakdown id="dev-h" title="By device" items={devices} />
        <Breakdown id="type-h" title="By query type" items={types} />
      </div>

      <p className="caption">Simulated data. The real page reads the VM&rsquo;s report every [N] seconds.</p>
    </div>
  )
}
