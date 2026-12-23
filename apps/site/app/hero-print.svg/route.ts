import { printSheet } from "../../lib/print-sheet";

// Drawn once, when the site is built.
export const dynamic = "force-static";

export const GET = () => new Response(printSheet(), { headers: { "Content-Type": "image/svg+xml" } });
