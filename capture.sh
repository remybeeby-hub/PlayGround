#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL to capture.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the installed runtime scripts.}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
# The runtime capture helper classifies browser/navigation infrastructure failures
# as temporary (75), checks page errors in strict mode, and always closes its browser.
exec /usr/bin/time -p env CAPTURE_STRICT=1 node "$RUNTIME_DIR/scripts/default-capture.mjs"
