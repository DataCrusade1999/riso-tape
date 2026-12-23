"use client";
import { LiveLog } from "@datacrusade1999/riso-tape/react";

const entries = [
  { id: "2", at: new Date("2026-01-01T09:00:20Z"), source: "Laptop", domain: "ads.example.com", result: "blocked" as const },
  { id: "1", at: new Date("2026-01-01T09:00:10Z"), source: "Phone", domain: "news.example.com", result: "allowed" as const },
];

export default function Example() {
  return <LiveLog label="Recent queries" entries={entries} maxRows={4} />;
}
