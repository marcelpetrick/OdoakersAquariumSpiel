#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
# SPDX-License-Identifier: GPL-3.0-or-later

# -----------------------------------------------------------------------------
# bump-version.sh — bump the SemVer version and open a CHANGELOG section.
#
# Every commit bumps the version (AGENTS.md): patch for fixes, docs, tooling
# and small changes, minor for features, major for breaking changes.
#
# Usage:
#   scripts/bump-version.sh <patch|minor|major> <section> <entry> [<entry>...]
#
#   section  Keep-a-Changelog heading: Added, Changed, Fixed, Removed
#   entry    one bullet line each
#
# Example:
#   scripts/bump-version.sh minor Added "Eggs hatch into crab, fish and turtle."
#
# Updates package.json and package-lock.json (npm version, no git tag) and
# inserts "## [X.Y.Z] — YYYY-MM-DD" at the top of CHANGELOG.md. Prints the new
# version. It does not commit.
# -----------------------------------------------------------------------------

set -euo pipefail

if [[ $# -lt 3 ]]; then
    sed -n '/^# Usage:/,/^# Example:/p' "$0" | sed 's/^# \{0,1\}//' | sed '$d' >&2
    exit 2
fi

level="$1"
section="$2"
shift 2
case "${level}" in patch | minor | major) ;; *)
    echo "level must be patch, minor or major" >&2
    exit 2
    ;;
esac

cd "$(dirname "${BASH_SOURCE[0]}")/.."
version=$(npm version "${level}" --no-git-tag-version | sed 's/^v//')

entries=""
for entry in "$@"; do entries+="- ${entry}"$'\n'; done
block="## [${version}] — $(date +%F)"$'\n\n'"### ${section}"$'\n\n'"${entries}"

# Insert the new block before the first existing version heading.
# shellcheck disable=SC2016 # the backticks are JavaScript, not the shell
node -e '
const fs = require("fs");
const [block] = process.argv.slice(1);
const text = fs.readFileSync("CHANGELOG.md", "utf8");
const at = text.indexOf("\n## [");
fs.writeFileSync("CHANGELOG.md", at < 0 ? `${text.trimEnd()}\n\n${block}` : `${text.slice(0, at + 1)}${block}\n${text.slice(at + 1)}`);
' "${block}"
echo "${version}"
