#!/usr/bin/env bash
# Builds the public site, served by Vercel:
# the Next showcase (apps/site) at the root, Storybook under /storybook/, and playground/ as the
# 3D showcase under /showcase/. Run from the repo root after `npm ci`. Output: _site/.
set -euo pipefail

npm run build
npm run build -w apps/storybook

# A relative base, so its pages work wherever the site is served.
(cd playground && npm ci && npm run build -- --base=./)

# The Next app installs the packed package, as a consumer would.
PACK_DIR="$(mktemp -d)"
npm pack -w packages/core --pack-destination "$PACK_DIR"
TARBALL="$(ls "$PACK_DIR"/*.tgz)"

rm -rf _site
node scripts/build-site-app.mjs "$TARBALL" _site

mkdir -p _site/showcase _site/storybook
# Storybook's static output uses relative paths, so it works under /storybook/ with no base flag.
cp -r apps/storybook/storybook-static/. _site/storybook/
cp -r playground/dist/. _site/showcase/

# The Next pages count their own visits (apps/site/lib/theme-layout.tsx); these are plain HTML. The script exists only on Vercel.
if [ -n "${VERCEL:-}" ]; then
  sed -i 's#</head>#<script defer src="/_vercel/insights/script.js"></script></head>#' \
    _site/storybook/index.html _site/showcase/index.html _site/showcase/bands/index.html _site/showcase/gazette/index.html
fi

node scripts/check-site.mjs _site
