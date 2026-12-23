#!/usr/bin/env bash
# Serves an editor from another repository at /editor/<name>/. As root, after install.sh:
#   ./add-editor.sh mobs git@github.com:owner/repo.git [branch]
# The first time it makes a read-only key for that repository and shows the public part: add it on GitHub, in the
# repository's Settings > Deploy keys, without write access. Then run the same command again. The private part never leaves this machine.
set -euo pipefail

ENV_FILE=/etc/artifact-host.env
SERVICE=artifact-host
name=${1:-} repo=${2:-} branch=${3:-publicado}

[ "$(id -u)" = 0 ] || { echo "Run it as root" >&2; exit 1; }
[[ "$name" =~ ^[a-z][a-z0-9-]{0,29}$ && "$repo" =~ ^git@github\.com:[A-Za-z0-9._-]+/[A-Za-z0-9._-]+\.git$ && "$branch" =~ ^[A-Za-z0-9_][A-Za-z0-9._/-]*$ ]] || { echo "Usage: $0 name git@github.com:owner/repo.git [branch]" >&2; exit 1; }
[ -f "$ENV_FILE" ] || { echo "Run install.sh first" >&2; exit 1; }
DATA_DIR=$(sed -n 's/^DATA_DIR=//p' "$ENV_FILE")
DATA_DIR=${DATA_DIR:-/var/lib/artifact-host}
command -v ssh-keygen >/dev/null || { apt-get update -q; DEBIAN_FRONTEND=noninteractive apt-get install -yq openssh-client; }

keys=$DATA_DIR/keys
install -d -o "$SERVICE" -g "$SERVICE" -m 700 "$keys"
# GitHub's own keys, from its API over https, so nobody can take its place.
meta=$(curl -fsS https://api.github.com/meta) || { echo "GitHub's API does not answer. Try again later" >&2; exit 1; }
node -e 'for (const key of JSON.parse(require("node:fs").readFileSync(0, "utf8")).ssh_keys) console.log("github.com " + key)' <<<"$meta" > "$keys/known_hosts"
[ -f "$keys/$name" ] || ssh-keygen -q -t ed25519 -N "" -C "artifact-host $name (read only)" -f "$keys/$name"
chown -R "$SERVICE:$SERVICE" "$keys"
chmod 600 "$keys/$name"

ssh_command="ssh -F /dev/null -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$keys/known_hosts -o IdentitiesOnly=yes -i $keys/$name"
if ! (cd / && HOME=$DATA_DIR GIT_SSH_COMMAND=$ssh_command git ls-remote --heads "$repo") > /dev/null 2>&1; then
  echo "This machine can't read $repo yet. Add this deploy key to the repository, WITHOUT write access, and run the same command again:"
  echo
  cat "$keys/$name.pub"
  echo
  echo "https://github.com/$(sed -E 's/^git@github\.com:(.*)\.git$/\1/' <<<"$repo")/settings/keys/new"
  exit 2
fi

node - "$DATA_DIR/editors.json" "$name" "$repo" "$branch" <<'JS'
const fs = require("node:fs"), [, , file, name, repo, branch] = process.argv;
const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
all[name] = { repo, branch };
fs.writeFileSync(file, JSON.stringify(all, null, 2) + "\n");
JS
chown "$SERVICE:$SERVICE" "$DATA_DIR/editors.json"
systemctl restart "$SERVICE"

public=$(sed -n 's/^PUBLIC_URL=//p' "$ENV_FILE") port=$(sed -n 's/^PORT=//p' "$ENV_FILE")
for _ in $(seq 30); do
  if [ "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${port:-8080}/editor/$name/")" = 302 ]; then
    echo "Ready: $public/editor/$name/"
    exit 0
  fi
  sleep 1
done
echo "The key works, but the branch \"$branch\" has no version yet, or it can't be downloaded. The host looks again every 10 minutes. See: journalctl -u $SERVICE -n 20" >&2
