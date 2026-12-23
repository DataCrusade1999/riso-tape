"use client";
import { useState } from "react";
import { Counter, CounterGroup, Grid, GridItem, LiveChart, LiveLog, Panel, StatusBadge } from "@datacrusade1999/riso-tape/react";
import { services, useMadeUpFeed } from "./made-up-data";
import "./overprint-dashboard.css";

const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}% of queries`;

export function OverprintDashboard() {
  const [paused, setPaused] = useState(false);
  const feed = useMadeUpFeed(!paused);
  const status = paused ? "paused" : "live";

  return (
    <Panel className="dashboard" aria-labelledby="dashboard-title">
      <div className="dashboard__head">
        <h3 id="dashboard-title">Home resolver</h3>
        <StatusBadge status={status} />
        <p>Made-up data, with a new report every 10 seconds.</p>
      </div>

      <CounterGroup>
        <Counter label="Queries today" value={feed.queries} delta={`+${feed.lastMinute} in the last minute`} />
        <Counter label="Blocked" value={feed.blocked} delta={percent(feed.blocked, feed.queries)} />
        <Counter label="Answered from cache" value={feed.cached} delta={percent(feed.cached, feed.queries)} />
        <Counter label="Devices" value={14} delta="2 new this week" />
      </CounterGroup>

      <div>
        <h4 id="dashboard-services">Services</h4>
        <Grid as="ul" className="dashboard__services" aria-labelledby="dashboard-services">
          {services.map((service) => (
            <GridItem as="li" key={service.name} span={{ md: 6, lg: 4 }}>
              {service.name}
              <StatusBadge status={service.status} label={service.label} />
            </GridItem>
          ))}
        </Grid>
      </div>

      <Grid>
        <GridItem span={{ md: 12, xl: 6 }}>
          <LiveChart title="Queries every 10 seconds" unit="queries" shareLabel="blocked" points={feed.points} yMax={80} status={status} intervalSeconds={10} />
        </GridItem>
        <GridItem span={{ md: 12, xl: 6 }}>
          <h4>Recent queries, a sample</h4>
          <LiveLog label="Recent queries" entries={feed.entries} maxRows={8} paused={paused} onPausedChange={setPaused} />
        </GridItem>
      </Grid>
    </Panel>
  );
}
