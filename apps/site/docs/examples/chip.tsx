"use client";
import { Chip, FilterChipGroup, FilterChipGroupItem } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <Chip>Self-hosted</Chip>
      <Chip tone="outline">v2</Chip>
      <FilterChipGroup type="multiple" defaultValue={["dns"]} aria-label="Filter by tag">
        <FilterChipGroupItem value="dns">DNS</FilterChipGroupItem>
        <FilterChipGroupItem value="audio">Audio</FilterChipGroupItem>
      </FilterChipGroup>
    </>
  );
}
