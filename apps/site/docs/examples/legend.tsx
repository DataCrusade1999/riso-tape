import { Legend, PatternDefs } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <PatternDefs />
      <Legend
        aria-label="Groups"
        items={[
          { label: "Kites", slot: 1 },
          { label: "Kite allies", slot: 1, screen: "hatch" },
          { label: "Others", slot: "other", screen: "dots" },
        ]}
      />
    </>
  );
}
