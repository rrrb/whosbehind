#!/usr/bin/env bash
# Packages the built tree into a WebOS .ipk installer using ares-package
# from the WebOS TV CLI. See:
#   https://webostv.developer.lge.com/develop/tools/cli-installation
#
# Usage: scripts/package.sh [--install <deviceName>]
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
"$here/scripts/build.sh"
if ! command -v ares-package >/dev/null 2>&1; then
  echo "error: ares-package not on PATH — install the WebOS TV CLI." >&2
  exit 1
fi
rm -rf "$here/dist"
mkdir -p "$here/dist"
ares-package -o "$here/dist" "$here/build"
echo "ipk written to $here/dist"
if [[ "${1:-}" == "--install" ]]; then
  device="${2:-}"
  if [[ -z "$device" ]]; then echo "usage: --install <deviceName>" >&2; exit 2; fi
  ipk=$(ls "$here"/dist/*.ipk | head -n1)
  ares-install --device "$device" "$ipk"
  ares-launch --device "$device" "$(python3 -c 'import json,sys; print(json.load(open("'"$here"'/webos-meta/appinfo.json"))["id"])')"
fi
