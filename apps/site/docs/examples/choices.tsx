import { Checkbox, RadioGroup, SegmentedControl, Switch } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <Checkbox label="Email me a copy" defaultChecked />
      <Switch label="Block ads" defaultChecked />
      <RadioGroup
        legend="Keep logs for"
        defaultValue="week"
        options={[
          { value: "day", label: "A day" },
          { value: "week", label: "A week" },
        ]}
      />
      <SegmentedControl
        label="Range"
        defaultValue="24h"
        options={[
          { value: "1h", label: "1 hour" },
          { value: "24h", label: "24 hours" },
          { value: "7d", label: "7 days" },
        ]}
      />
    </>
  );
}
