#!/bin/sh
# Starts a camera game in a new folder:  new-game.sh ~/Projects/MyGame my-game
set -e
[ -n "$1" ] && [ -n "$2" ] || { echo "Usage: new-game.sh <folder> <web-address-name>"; exit 1; }
if [ -e "$1/index.html" ]; then echo "$1 already has an index.html, so nothing was copied."; exit 1; fi
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$1/.claude"
cp -R "$here/starter/." "$1/"
sed "s/CHANGE-ME/$2/" "$here/starter/wrangler.jsonc" > "$1/wrangler.jsonc"
[ -e "$1/.claude/launch.json" ] || echo '{"version":"0.0.1","configurations":[{"name":"game","runtimeExecutable":"python3","runtimeArgs":["-m","http.server","8791","--bind","127.0.0.1"],"port":8791,"autoPort":false}]}' > "$1/.claude/launch.json"
printf 'node_modules\ndist\n.wrangler\n' > "$1/.gitignore"
echo "Ready in $1"
