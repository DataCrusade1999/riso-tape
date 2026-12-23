import facts from "../release.json";

export interface Release {
  version: string;
  /** "2026-12-20" */
  date: string;
  sections: { title: string; items: string[] }[];
}

/** scripts/build-site-app.mjs writes release.json over the empty one in the repo, which a local build uses. */
export const { version, releases } = facts as { version: string | null; releases: Release[] };
