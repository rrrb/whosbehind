#!/usr/bin/env bash
# Assembles the on-device tree under ./build/ by combining src/ and
# webos-meta/. Nothing is transpiled — the app is vanilla ES5-ish JS
# and plain HTML so it runs on WebOS 3.0+ WebKit.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
out="$here/build"
rm -rf "$out"
mkdir -p "$out"
cp -R "$here/src/." "$out/"
cp -R "$here/webos-meta/." "$out/"
echo "built to $out"
