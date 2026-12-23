import { useState } from "react";
import { Button, Panel, StatusBadge } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  const [live, setLive] = useState(true);
  return (
    <Panel>
      <h2>Home resolver</h2>
      <p>Blocks ads for every device in the house.</p>
      <p>
        <StatusBadge status={live ? "live" : "paused"} />
      </p>
      <Button variant="primary" onClick={() => setLive(!live)}>
        {live ? "Pause" : "Start"}
      </Button>
    </Panel>
  );
}
