// Pulls in the package's declarations for tsconfig.pkg.json, which keeps skipLibCheck off
// (the app's own tsconfig skips lib checks, so Vite's Node-typed declarations need no @types/node).
export type * from "@datacrusade1999/riso-tape/react";
