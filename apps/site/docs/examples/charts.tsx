import { DeltaBar, ShareBar, SourceLine } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <ShareBar
        title="Seats, by group"
        unit="seats"
        segments={[
          { label: "Kites", slot: 1, value: 27 },
          { label: "Herons", slot: 2, value: 19 },
          { label: "Others", slot: "other", screen: "dots", value: 6 },
        ]}
        marker={{ value: 27, label: "Majority" }}
      />
      <DeltaBar
        title="Change since last time"
        unit="seats"
        rows={[
          { label: "Kites", slot: 1, value: 8 },
          { label: "Herons", slot: 2, value: -5 },
        ]}
      />
      <SourceLine source="A made-up count" updated="4 June, 23:40" />
    </>
  );
}
