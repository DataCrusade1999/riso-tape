#!/usr/bin/env bash
# Builds the site for Vercel the same way .github/workflows/pages.yml does: the landing page in
# site/ at the root, on the built tokens, and the playground under /playground/. Run from the
# repo root after `npm ci`. Output: _site/.
set -euo pipefail

npm run build

# A relative base, so the playground works wherever the site is served.
(cd playground && npm ci && npm run build -- --base=./)

rm -rf _site
mkdir -p _site/playground
cp -r site/. _site/
cp packages/core/dist/css/tokens.css packages/core/dist/css/grounds.css _site/
cp -r playground/dist/. _site/playground/
