#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
STATIC_DIR="$PROJECT_DIR/dist"
METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

# This static game has no runtime dependencies. Install them if a package manifest
# is introduced, then stage the current app source as the production build.
if [[ -f package.json ]]; then
  /usr/bin/time -p npm install
fi
/usr/bin/time -p mkdir -p "$STATIC_DIR"
/usr/bin/time -p node "$PROJECT_DIR/build-static.mjs"
/usr/bin/time -p mkdir -p "$METADATA_DIR"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const [file, project, directory]=process.argv.slice(1); fs.writeFileSync(file, JSON.stringify({project,directory}, null, 2)+"\n")' \
  "$METADATA_DIR/deployment-output.json" "$PROJECT_DIR" "$STATIC_DIR"

# Stay in the foreground so the runtime launcher can supervise this server.
exec /usr/bin/time -p env STATIC_DIR="$STATIC_DIR" PORT="$PORT" node "$PROJECT_DIR/serve-static.mjs"
