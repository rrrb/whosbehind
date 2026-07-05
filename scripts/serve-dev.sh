#!/usr/bin/env bash
# Serve the src/ tree with python's stdlib server for desktop-browser
# testing. Remote-key mapping falls back to arrow keys + Enter + Backspace,
# and the streaming layer will surface its "not implemented" error just
# like it will on-device.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
port="${1:-8080}"
cd "$here/src"
echo "http://localhost:$port"
exec python3 -m http.server "$port"
