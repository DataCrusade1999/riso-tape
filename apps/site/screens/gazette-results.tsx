"use client";
import { type Column, Counter, CounterGroup, DataTable, Grid, GridItem, LiveChart, Panel, ShareBar, StatusBadge, Swatch } from "@datacrusade1999/riso-tape/react";
import { clock, counts, lastCount, parties, type Party, SEATS, votesCounted } from "./made-up-results";
import "./gazette-results.css";

const declared = parties.reduce((seats, party) => seats + party.won, 0);
const signed = (points: number) => `${points < 0 ? "−" : "+"}${Math.abs(points).toFixed(1)}`;

const columns: Column<Party>[] = [
  {
    id: "party",
    header: "Party",
    cell: (party) => (
      <span className="results__party">
        <Swatch slot={party.slot} />
        {party.name}
      </span>
    ),
  },
  { id: "won", header: "Won", numeric: true, cell: (party) => party.won },
  { id: "leading", header: "Leading", numeric: true, cell: (party) => party.leading },
  { id: "share", header: "Vote share", numeric: true, cell: (party) => `${party.share.toFixed(1)}%` },
  { id: "change", header: "Change", numeric: true, cell: (party) => signed(party.change) },
];

export function GazetteResults() {
  return (
    <Panel className="results" aria-labelledby="results-title">
      <div className="results__head">
        <h3 id="results-title">Riverland Assembly, election night</h3>
        <StatusBadge status="live" label="Counting" />
        <p>
          A made-up place with made-up parties. {SEATS} seats, {SEATS / 2 + 1} for a majority.
        </p>
      </div>

      <CounterGroup>
        <Counter label="Seats declared" value={declared} format={(seats) => `${seats} of ${SEATS}`} delta={`${SEATS - declared} still counting`} />
        <Counter label="Votes counted" value={votesCounted} delta="91% of the expected total" />
        <Counter label="Turnout" value={67.4} format={(percent) => `${percent}%`} delta="up 2.2 points" />
        <Counter label="Last update" value={lastCount} format={clock} delta="every 10 minutes" />
      </CounterGroup>

      <ShareBar
        title="Seats declared so far"
        unit="seats"
        segments={parties.map((party) => ({ label: party.name, slot: party.slot, value: party.won }))}
        total={SEATS}
        marker={{ value: SEATS / 2 + 1, label: "Majority" }}
        restLabel="Still counting"
      />

      <Grid>
        <GridItem span={{ md: 12, xl: 6 }}>
          <DataTable caption="Seats by party" columns={columns} rows={parties} getRowId={(party) => party.name} />
        </GridItem>
        <GridItem span={{ md: 12, xl: 6 }}>
          <LiveChart title="Votes counted every 10 minutes" unit="votes" points={counts} yMax={60000} status="live" intervalSeconds={600} formatTime={clock} />
        </GridItem>
      </Grid>
    </Panel>
  );
}
