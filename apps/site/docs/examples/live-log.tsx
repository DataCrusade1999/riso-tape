"use client";
import { LiveLog } from "@datacrusade1999/riso-tape/react";

const entries = [
  { id: "2", at: new Date(2026, 0, 1, 9, 0, 20), source: "Laptop", domain: "ads.example.com", result: "blocked" as const },
  { id: "1", at: new Date(2026, 0, 1, 9, 0, 10), source: "Phone", domain: "news.example.com", result: "allowed" as const },
];

export default function Example() {
  return <LiveLog label="Recent queries" entries={entries} maxRows={4} />;
}
