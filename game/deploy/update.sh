#!/bin/bash
# Run on the Mac: uploads the built game (npm run build) and installs it on the server.
# Asks once for the key's passphrase or the server password, and once for permission to install.
set -euo pipefail
cd "$(dirname "$0")/.."
HOST=$(cat deploy/host) # the login, such as name@server; kept out of git
TMP=$(mktemp -d)
SSH="ssh -o ControlMaster=auto -o ControlPersist=60 -o ControlPath=$TMP/s"
trap '$SSH -O exit $HOST 2>/dev/null; rm -rf "$TMP"' EXIT
$SSH $HOST true
echo "Uploading..."
rsync -az --delete --exclude .DS_Store -e "$SSH" dist/ "$HOST:hideout-havoc/public/"
rsync -az --exclude node_modules --exclude '*.test.js' --exclude '*.db*' -e "$SSH" server deploy "$HOST:hideout-havoc/"
$SSH $HOST 'cd ~/hideout-havoc/server && npm ci --omit=dev --no-fund --no-audit --silent'
$SSH -t $HOST 'sudo bash ~/hideout-havoc/deploy/setup.sh'
