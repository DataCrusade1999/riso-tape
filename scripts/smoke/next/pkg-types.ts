// Pulls in the package's declarations for tsconfig.pkg.json, which keeps skipLibCheck off.
// The app's own tsconfig skips lib checks, as Next's template does: Next's .d.ts need DOM
// types (URLPattern) newer than the TypeScript a consumer may have.
export type * from "@datacrusade1999/riso-tape/react";
