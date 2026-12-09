// CSS features above the browser floor in the README (Chrome/Edge 111, Safari 16.4, Firefox 128).
// The token CSS (test/build.test.mjs) and the React stylesheet (check-react-dist.mjs) must not use them.
export const ABOVE_FLOOR =
  /@starting-style|@scope|@position-try|anchor-name|position-anchor|light-dark\(|field-sizing|interpolate-size|text-wrap\s*:\s*(?:pretty|balance)|@container\s+style\(|calc-size\(|(?<![\w-])if\(/;
