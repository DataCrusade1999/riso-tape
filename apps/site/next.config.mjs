/** @type {import("next").NextConfig} */
export default {
  output: "export",
  trailingSlash: true,
  // The app has several root layouts and no app/layout.tsx, so the 404 is app/global-not-found.tsx.
  experimental: { globalNotFound: true },
};
