#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
# SPDX-License-Identifier: GPL-3.0-or-later

# -----------------------------------------------------------------------------
# localPipeline.sh
#
# Purpose:
#   Run the complete verification pipeline of Odoakers Aquarium locally and
#   summarize the outcome in one place. GitHub Actions runs exactly this script
#   (with --noRun), so a green local run means a green CI run. Mutation testing is
#   not part of it: it takes hours on one machine and has its own workflow.
#
# What it does:
#   1. Check prerequisites (Node.js 24+, npm)
#   2. Install dependencies from package-lock.json (npm ci)
#   3. Lint: ESLint (type-checked), Prettier, Stylelint, markdownlint, SPDX headers,
#      and ShellCheck over this script and scripts/*.sh
#   4. REUSE compliance with the official tool (skipped when uv is missing)
#   4a. hadolint for the Dockerfile and actionlint for the workflows: the installed tool,
#      else its pinned Docker image, else skipped
#   5. Typecheck with tsc --noEmit, then knip for unused files, exports and dependencies
#   6. Unit and integration tests with coverage; fails below 99 %
#   6a. npm audit of the runtime dependencies, failing on high or critical advisories
#      (skipped when the registry cannot be reached)
#   7. Production build with Vite into dist/, then its size budget (scripts/bundle-budget.mjs)
#   8. End-to-end tests with Playwright in Google Chrome, then the accessibility checks
#      (axe-core, fails on serious or critical violations)
#   9. Docker image build, smoke test and the @smoke E2E tests against the container
#      (skipped with --noDocker or without Docker)
#  10. Launch the preview server and open the game (suppressed with --noRun)
#  11. Print a stage-by-stage summary
#
# Invocation:
#   ./localPipeline.sh                 full run, opens the game at the end
#   ./localPipeline.sh --noRun         CI mode: no browser, no preview server
#   ./localPipeline.sh --noDocker      skip the Docker stage
#   ./localPipeline.sh --noE2E         skip the Playwright stage (quick local loop)
#   ./localPipeline.sh --verbose       stream every stage's output
#   ./localPipeline.sh --help
#
# Stage logs are written to .localPipeline/<stage>.log.
#
# Exit codes:
#   0  all mandatory stages succeeded (skipped stages do not fail the run)
#   1  one or more stages failed
#   2  invalid command line arguments
# -----------------------------------------------------------------------------

set -u
set -o pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT
readonly LOG_DIR="${PROJECT_ROOT}/.localPipeline"
readonly IMAGE_TAG="odoakers-aquarium:pipeline"
readonly HADOLINT_IMAGE="hadolint/hadolint:v2.17.0"
readonly ACTIONLINT_IMAGE="rhysd/actionlint:1.7.12"

NO_RUN=0
NO_DOCKER=0
NO_E2E=0
VERBOSE=0
FAILED=0
declare -a SUMMARY=()

print_usage() {
    sed -n '/^# Invocation:/,/^# Exit codes:/p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//' | sed '$d'
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --noRun) NO_RUN=1 ;;
        --noDocker) NO_DOCKER=1 ;;
        --noE2E) NO_E2E=1 ;;
        --verbose) VERBOSE=1 ;;
        -h | --help)
            print_usage
            exit 0
            ;;
        *)
            printf 'Unknown option: %s\n\n' "$1" >&2
            print_usage >&2
            exit 2
            ;;
    esac
    shift
done

cd "${PROJECT_ROOT}" || exit 1
mkdir -p "${LOG_DIR}"

# run_stage <name> <command...>: run one stage, log its output, record the result.
run_stage() {
    local name="$1"
    shift
    local log="${LOG_DIR}/${name// /_}.log"
    local start end status
    start=$(date +%s)
    printf '\n\033[1;34m==> %s\033[0m\n' "${name}"
    if [[ ${VERBOSE} -eq 1 ]]; then
        "$@" 2>&1 | tee "${log}"
    else
        "$@" >"${log}" 2>&1
    fi
    status=$?
    end=$(date +%s)
    if [[ ${status} -eq 0 ]]; then
        SUMMARY+=("PASS  ${name} ($((end - start))s)")
        printf '\033[32mPASS\033[0m %s\n' "${name}"
    else
        FAILED=1
        SUMMARY+=("FAIL  ${name} ($((end - start))s) -> ${log}")
        printf '\033[31mFAIL\033[0m %s (last lines of %s)\n' "${name}" "${log}"
        tail -n 30 "${log}"
    fi
    return "${status}"
}

skip_stage() {
    SUMMARY+=("SKIP  $1 ($2)")
    printf '\n\033[33mSKIP\033[0m %s (%s)\n' "$1" "$2"
}

check_prerequisites() {
    command -v node >/dev/null || { echo 'node is missing'; return 1; }
    command -v npm >/dev/null || { echo 'npm is missing'; return 1; }
    local major
    major=$(node -p 'process.versions.node.split(".")[0]')
    echo "node $(node -v), npm $(npm -v)"
    [[ ${major} -ge 24 ]] || { echo "Node.js 24 or newer required"; return 1; }
}

have_docker() {
    command -v docker >/dev/null && docker info >/dev/null 2>&1
}

lint_dockerfile() {
    if command -v hadolint >/dev/null; then
        hadolint Dockerfile
    else
        docker run --rm -i "${HADOLINT_IMAGE}" <Dockerfile
    fi
}

lint_workflows() {
    if command -v actionlint >/dev/null; then
        actionlint -color
    else
        docker run --rm -v "${PROJECT_ROOT}:/repo" --workdir /repo "${ACTIONLINT_IMAGE}" -color
    fi
}

# lint_tool <stage> <tool> <function>: run a linter that may come as a binary or a Docker image.
lint_tool() {
    if command -v "$2" >/dev/null || have_docker; then
        run_stage "$1" "$3"
    else
        skip_stage "$1" "neither $2 nor Docker available"
    fi
}

# Serve the image on a free port, check page, asset, /healthz and non-root, then run @smoke E2E tests.
docker_smoke() {
    ./scripts/docker-smoke.sh "${IMAGE_TAG}" --e2e
}

run_stage "prerequisites" check_prerequisites || { printf '\nAborting: prerequisites missing.\n'; exit 1; }
run_stage "install" npm ci --no-audit --no-fund || { printf '\nAborting: install failed.\n'; exit 1; }
run_stage "lint" npm run lint
if command -v uvx >/dev/null; then
    run_stage "reuse" uvx reuse lint
else
    skip_stage "reuse" "uv not installed"
fi
lint_tool "hadolint" hadolint lint_dockerfile
lint_tool "actionlint" actionlint lint_workflows
run_stage "typecheck" npm run typecheck
run_stage "knip" npm run knip
run_stage "coverage" npm run coverage
if npm ping >/dev/null 2>&1; then
    run_stage "audit" npm audit --omit=dev --audit-level=high
else
    skip_stage "audit" "npm registry not reachable"
fi
run_stage "build" npm run build && run_stage "budget" npm run budget

if [[ ${NO_E2E} -eq 1 ]]; then
    skip_stage "e2e" "--noE2E"
    skip_stage "a11y" "--noE2E"
else
    run_stage "e2e" npm run e2e
    run_stage "a11y" npm run a11y
fi

if [[ ${NO_DOCKER} -eq 1 ]]; then
    skip_stage "docker" "--noDocker"
elif [[ ! -f Dockerfile ]]; then
    skip_stage "docker" "no Dockerfile yet"
elif ! have_docker; then
    skip_stage "docker" "Docker not available"
else
    run_stage "docker build" docker build -t "${IMAGE_TAG}" . && run_stage "docker smoke" docker_smoke
fi

printf '\n\033[1m==> Summary\033[0m\n'
printf '  %s\n' "${SUMMARY[@]}"
if [[ -f coverage/coverage-summary.json ]]; then
    # shellcheck disable=SC2016 # the backticks are JavaScript, not the shell
    node -e 'const t=require("./coverage/coverage-summary.json").total; console.log(`  coverage: statements ${t.statements.pct}%, branches ${t.branches.pct}%, functions ${t.functions.pct}%, lines ${t.lines.pct}%`)'
fi

if [[ ${FAILED} -ne 0 ]]; then
    printf '\n\033[31mPipeline FAILED\033[0m\n'
    exit 1
fi
printf '\n\033[32mPipeline PASSED\033[0m\n'

if [[ ${NO_RUN} -eq 0 ]]; then
    printf '\nStarting the game at http://localhost:4187 (Ctrl+C to stop)\n'
    if [[ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ]] && command -v xdg-open >/dev/null; then
        (sleep 2 && xdg-open http://localhost:4187 >/dev/null 2>&1) &
    fi
    npm run preview
fi
