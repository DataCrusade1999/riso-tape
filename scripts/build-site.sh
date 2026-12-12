#!/usr/bin/env bash
# Builds the public site, for GitHub Pages (.github/workflows/pages.yml) and Vercel alike:
# Storybook at the root as the docs, the type specimen and grounds pages from site/ at their old
# URLs (/type/, /grounds/), and the playground under /playground/. Run from the repo root after
# `npm ci`. Output: _site/.
set -euo pipefail

npm run build
npm run build -w apps/storybook

# A relative base, so the playground works wherever the site is served.
(cd playground && npm ci && npm run build -- --base=./)

rm -rf _site
mkdir -p _site/playground
cp -r site/. _site/
# Storybook is the root page (#106); it replaced the old landing page.
cp -r apps/storybook/storybook-static/. _site/
cp packages/core/dist/css/tokens.css packages/core/dist/css/grounds.css _site/
cp -r playground/dist/. _site/playground/
