#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
# SPDX-License-Identifier: GPL-3.0-or-later

# -----------------------------------------------------------------------------
# docker-smoke.sh — start an image and check that it serves the game.
#
# Usage:
#   scripts/docker-smoke.sh <image> [--e2e]
#
# Runs the image on a free local port, waits for Docker's health check to
# report "healthy", then fetches the page, a JavaScript asset and /healthz and
# checks that nginx does not run as root. With --e2e it also runs the
# Playwright tests tagged @smoke against the container, which proves the game
# really starts behind the image's Content-Security-Policy.
# The container is always removed again. Exit code 0 on success, 1 otherwise.
# Used by localPipeline.sh and the Docker workflow.
# -----------------------------------------------------------------------------

set -euo pipefail

image="${1:?usage: scripts/docker-smoke.sh <image> [--e2e]}"
e2e="${2:-}"
name="aquarium-smoke-$$"

cleanup() {
    docker rm -f "${name}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run -d --name "${name}" -p 127.0.0.1::8080 "${image}" >/dev/null
port=$(docker port "${name}" 8080/tcp | head -n1 | sed 's/.*://')
echo "container ${name} on port ${port}"

for _ in $(seq 1 30); do
    health=$(docker inspect -f '{{.State.Health.Status}}' "${name}")
    [[ "${health}" == "healthy" ]] && break
    sleep 1
done
[[ "${health}" == "healthy" ]] || { echo "container did not become healthy (${health})"; docker logs "${name}"; exit 1; }

base="http://127.0.0.1:${port}"
page=$(curl -fsS "${base}/")
grep -q '<title>Odoakers Aquarium</title>' <<<"${page}" || { echo "page does not look like the game"; exit 1; }
asset=$(grep -o 'assets/index-[^"]*\.js' <<<"${page}" | head -n1)
[[ -n "${asset}" ]] || { echo "no script asset referenced"; exit 1; }
curl -fsS -o /dev/null "${base}/${asset}"
[[ "$(curl -fsS "${base}/healthz")" == "ok" ]] || { echo "/healthz did not answer ok"; exit 1; }
user=$(docker exec "${name}" id -u)
[[ "${user}" != "0" ]] || { echo "container runs as root"; exit 1; }
echo "smoke test passed: page, ${asset}, /healthz, non-root user ${user}"

if [[ "${e2e}" == "--e2e" ]]; then
    BASE_URL="${base}" npx playwright test --grep @smoke
fi
