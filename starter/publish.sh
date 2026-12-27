#!/bin/sh
# Copies only the public files into dist/, then publishes that folder to Cloudflare.
# Practice run: ./publish.sh --dry-run     Add any new page or script to FILES.
set -e
cd "$(dirname "$0")"
FILES="index.html tracker.js hands.js voice.js voice.json voice.mp3 sound.js songs.js vendor"
rm -rf dist && mkdir dist
cp -R $FILES dist/
echo "Publishing exactly these files:"; (cd dist && find . -type f | sort)
[ -d node_modules/wrangler ] || npm install --save-dev wrangler@4
WRANGLER_HIDE_BANNER=true npx --no-install wrangler deploy "$@"
