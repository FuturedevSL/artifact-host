#!/usr/bin/env bash
# Installs or updates artifact-host on Debian or Ubuntu (a VM or an LXC), as root:
#   git clone https://github.com/FuturedevSL/artifact-host /opt/artifact-host
#   /opt/artifact-host/install.sh https://pages.example.com
# Run it again to update: it pulls the code and restarts. Settings and data stay.
set -euo pipefail

DIR=$(cd "$(dirname "$0")" && pwd)
ENV_FILE=/etc/artifact-host.env
DATA_DIR=/var/lib/artifact-host
SERVICE=artifact-host

[ "$(id -u)" = 0 ] || { echo "Run it as root" >&2; exit 1; }

if [ ! -f "$ENV_FILE" ]; then
  [[ "${1:-}" =~ ^https?://[^/]+$ ]] || { echo "Usage: $0 https://pages.example.com" >&2; exit 1; }
fi

export DEBIAN_FRONTEND=noninteractive
command -v curl >/dev/null && command -v git >/dev/null && command -v openssl >/dev/null || { apt-get update -q; apt-get install -yq curl ca-certificates git openssl gnupg; }

if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' 2>/dev/null; then
  command -v gpg >/dev/null || { apt-get update -q; apt-get install -yq gnupg; }
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/nodesource.gpg
  echo "deb [signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update -q
  apt-get install -yq nodejs
fi

if [ -f "$ENV_FILE" ] && [ -d "$DIR/.git" ] && [ "${SKIP_PULL:-}" != 1 ]; then
  git -C "$DIR" pull --ff-only
fi
(cd "$DIR" && npm ci --omit=dev --no-audit --no-fund)

id "$SERVICE" >/dev/null 2>&1 || useradd --system --home-dir "$DATA_DIR" --shell /usr/sbin/nologin "$SERVICE"
install -d -o "$SERVICE" -g "$SERVICE" -m 700 "$DATA_DIR"

if [ ! -f "$ENV_FILE" ]; then
  key=${AI_KEY:-}
  if [ -z "$key" ] && [ -t 0 ]; then
    read -rsp "AI server key (it is not shown; empty to leave it for later): " key
    echo
  fi
  umask 077
  # The key is written by the shell itself: as a command argument, other users could see it.
  while IFS= read -r line; do
    case "$line" in
      PUBLIC_URL=*) echo "PUBLIC_URL=$1" ;;
      MCP_TOKEN=*) echo "MCP_TOKEN=$(openssl rand -hex 32)" ;;
      AI_KEY=*) echo "AI_KEY=$key" ;;
      DATA_DIR=*) echo "DATA_DIR=$DATA_DIR" ;;
      HOST=*) echo "HOST=${HOST:-127.0.0.1}" ;;
      *) printf '%s\n' "$line" ;;
    esac
  done < "$DIR/.env.example" > "$ENV_FILE"
fi

cat > /etc/systemd/system/$SERVICE.service <<UNIT
[Unit]
Description=artifact-host: class pages with an MCP server
After=network-online.target
Wants=network-online.target

[Service]
User=$SERVICE
WorkingDirectory=$DIR
EnvironmentFile=$ENV_FILE
ExecStart=$(command -v node) src/server.js
Restart=always
RestartSec=3
UMask=0077
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable "$SERVICE"
systemctl restart "$SERVICE"

port=$(sed -n 's/^PORT=//p' "$ENV_FILE")
for _ in $(seq 20); do
  if curl -fs "http://127.0.0.1:${port:-8080}/health" >/dev/null; then
    echo "artifact-host is running on port ${port:-8080}."
    echo "MCP connector: $(sed -n 's/^PUBLIC_URL=//p' "$ENV_FILE")/mcp"
    echo "Its token is MCP_TOKEN in $ENV_FILE (only root can read it)."
    exit 0
  fi
  sleep 1
done
echo "It does not answer. Look at: journalctl -u $SERVICE -n 50" >&2
exit 1
