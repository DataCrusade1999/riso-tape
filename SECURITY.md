# Security policy

## Reporting a vulnerability

Report it privately through GitHub: open the repository's **Security** tab and
click **Report a vulnerability**, or go straight to
<https://github.com/DataCrusade1999/riso-tape/security/advisories/new>. Please
do not open a public issue, pull request or discussion for it.

Include what you found, where (a file, package or component), the steps to
reproduce it, and what an attacker could do with it.

## Scope

The code in this repository: the published packages built from `packages/`,
the `playground/` app, and `.github/workflows/`. The docs site and live
playground at <https://riso-tape.ashutosh-pandey.is-a.dev/> are built from the same code.

Out of scope: findings in third-party dependencies that aren't caused by how
this project uses them (report those upstream), denial-of-service and volume
testing, and social engineering.

## What to expect

This is a personal project maintained by one person. I aim to acknowledge a
report within 7 days and to keep you updated until it is fixed or closed.
Fixes ship in the latest release; there are no supported older versions.
