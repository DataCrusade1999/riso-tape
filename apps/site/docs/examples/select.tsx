import { Select } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <Select
      label="Region"
      defaultValue="mumbai"
      options={[
        { value: "mumbai", label: "Mumbai", group: "Asia" },
        { value: "singapore", label: "Singapore", group: "Asia" },
        { value: "frankfurt", label: "Frankfurt", group: "Europe" },
      ]}
    />
  );
}
