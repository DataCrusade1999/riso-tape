import { searchEntries } from "../../docs/search-entries";

// Written once, when the site is built. The header's search loads it when it is first opened.
export const dynamic = "force-static";

export const GET = () => Response.json(searchEntries());
