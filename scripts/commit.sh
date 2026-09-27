#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
# SPDX-License-Identifier: GPL-3.0-or-later

# -----------------------------------------------------------------------------
# commit.sh — the "green commit" routine: format, verify, commit, push.
#
# Usage:
#   scripts/commit.sh [--full] <conventional commit message> [<body>]
#
# Steps:
#   1. Apply Prettier and add SPDX headers to new files
#   2. Verify: lint, typecheck, coverage gate and build
#      (--full runs ./localPipeline.sh --noRun instead, including E2E and Docker)
#   3. Stage everything, commit with the given message and body, push
#
# The version must already be bumped (scripts/bump-version.sh); the script
# refuses to commit when package.json's version is unchanged since HEAD.
# -----------------------------------------------------------------------------

set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

full=0
if [[ "${1:-}" == "--full" ]]; then
    full=1
    shift
fi
if [[ $# -lt 1 ]]; then
    sed -n '/^# Usage:/,/^# Steps:/p' "$0" | sed 's/^# \{0,1\}//' | sed '$d' >&2
    exit 2
fi
message="$1"
body="${2:-}"

head_version=$(git show HEAD:package.json 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).version)}catch{console.log("")}})')
version=$(node -p 'require("./package.json").version')
if [[ "${version}" == "${head_version}" ]]; then
    echo "Version ${version} is unchanged: run scripts/bump-version.sh first." >&2
    exit 1
fi

npx prettier --write . >/dev/null
node scripts/spdx.mjs --fix >/dev/null

# Each check on its own line: `set -e` does not stop at a failure inside an `a && b` chain.
if [[ ${full} -eq 1 ]]; then
    ./localPipeline.sh --noRun
else
    npm run lint
    npm run typecheck
    npm run coverage
    npm run build
fi

# Everything in the working tree goes into the commit, untracked files included, so what was
# verified above is exactly what gets committed.
git add -A
if [[ -n "${body}" ]]; then
    git commit -q -m "${message}" -m "${body}"
else
    git commit -q -m "${message}"
fi
git push -q
git log --oneline -1
