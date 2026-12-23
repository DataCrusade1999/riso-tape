import {
  CellBar,
  Counter,
  CounterGroup,
  DataTable,
  Grid,
  GridItem,
  Heartbeat,
  LiveChart,
  LiveLog,
  Panel,
  deriveStatus,
} from '../../packages/core/dist/react/index.js'
import { BLOCKED, DEVICES, TYPES, type SimConfig, type SimState } from './sim'
import ReelsFallback from './fallbacks/ReelsFallback'

interface Props {
  state: SimState
  cfg: SimConfig
  onPausedChange: (paused: boolean) => void
  reelsSlotRef: (el: HTMLDivElement | null) => void
  reelsReady: boolean
}

const number = new Intl.NumberFormat('en')
const percent = (n: number) => `${n.toFixed(1)}%`
const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

interface Count {
  name: string
  count: number
}

/** A ranked count: a bar beside each number, from the package's table. */
function Counts({ caption, header, mono, rows }: { caption: string; header: string; mono?: boolean; rows: Count[] }) {
  const max = Math.max(...rows.map((r) => r.count))
  return (
    <DataTable
      caption={caption}
      rows={rows}
      getRowId={(r) => r.name}
      stack={false}
      columns={[
        { id: 'name', header, mono, cell: (r) => r.name },
        {
          id: 'count',
          header: 'Queries',
          numeric: true,
          cell: (r) => (
            <CellBar value={r.count} max={max}>
              {number.format(r.count)}
            </CellBar>
          ),
        },
      ]}
    />
  )
}

export default function DnsPanel({ state, cfg, onPausedChange, reelsSlotRef, reelsReady }: Props) {
  const { paused } = state
  const status = deriveStatus({ lastReportAt: state.lastReportAt, intervalMs: cfg.intervalSeconds * 1000, paused, staleAfter: 3 })
  const live = status === 'live' || status === 'paused' ? status : 'stale'
  const blocked = BLOCKED.map(([name], i) => ({ name, count: state.blockedDomains[i] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  return (
    <Panel className="dns">
      <div className="strip">
        <div className="slot slot-reels" ref={reelsSlotRef} aria-hidden="true" data-ready={reelsReady}>
          <ReelsFallback />
        </div>
        <div className="strip-main">
          <Heartbeat status={live} lastReportAt={state.lastReportAt} reportKey={state.reports} />
          <CounterGroup>
            <Counter variant="readout" label="Queries a second" value={state.qps} widthCh={2} />
            <Counter variant="readout" label="Queries today" value={state.today} widthCh={6} />
            <Counter variant="readout" label="Blocked" value={(state.blocked / state.today) * 100} format={percent} widthCh={5} />
          </CounterGroup>
        </div>
      </div>

      <Grid>
        <GridItem span={{ md: 12, lg: 6, xl: 'main' }}>
          <LiveChart
            title={`Queries every ${cfg.intervalSeconds} seconds`}
            unit="queries"
            shareLabel="blocked"
            points={state.points}
            yMax={cfg.yMax}
            status={live}
            pausedSince={clock(state.pausedAt)}
            intervalSeconds={cfg.intervalSeconds}
            height="fill"
          />
        </GridItem>
        <GridItem span={{ md: 12, lg: 6, xl: 'side' }}>
          <LiveLog label="Query log" entries={state.rows} paused={paused} onPausedChange={onPausedChange} />
        </GridItem>
        <GridItem span={{ md: 12, lg: 6, xl: 4 }}>
          <Counts caption="Top blocked domains" header="Domain" mono rows={blocked} />
        </GridItem>
        <GridItem span={{ md: 6, xl: 4 }}>
          <Counts caption="By device" header="Device" rows={DEVICES.map((name, i) => ({ name, count: state.devices[i] }))} />
        </GridItem>
        <GridItem span={{ md: 6, lg: 12, xl: 4 }}>
          <Counts caption="By query type" header="Type" mono rows={TYPES.map(([name], i) => ({ name, count: state.types[i] }))} />
        </GridItem>
      </Grid>

      <p className="caption">Simulated data: nothing here reads a real resolver.</p>
    </Panel>
  )
}
