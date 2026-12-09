#!/usr/bin/env bash
set -euo pipefail

# Venddly Production VM Setup Script (Ubuntu 24.04 LTS on Google Cloud Compute Engine)
# Usage: sudo bash infra/gcp/setup-vm.sh <BACKEND_DOMAIN>
# Example (no custom domain yet): sudo bash infra/gcp/setup-vm.sh 34.89.12.34.sslip.io
# Example (custom domain):        sudo bash infra/gcp/setup-vm.sh api.venddly.com

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
  echo "Usage: sudo bash infra/gcp/setup-vm.sh <BACKEND_DOMAIN>"
  echo "Example: sudo bash infra/gcp/setup-vm.sh 34.89.12.34.sslip.io"
  exit 1
fi

APP_USER="${SUDO_USER:-$USER}"
APP_DIR="/opt/venddly"

echo "[1/5] Installing system packages, Redis, and Caddy..."
apt-get update -y
apt-get install -y curl unzip git ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https redis-server

# Install official Caddy repo for automatic HTTPS
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
fi

echo "[2/5] Configuring Redis (noeviction + AOF persistence for BullMQ & WhatsApp auth cache)..."
sed -i 's/^#\? *maxmemory-policy .*/maxmemory-policy noeviction/' /etc/redis/redis.conf
sed -i 's/^appendonly .*/appendonly yes/' /etc/redis/redis.conf
grep -q '^maxmemory-policy noeviction' /etc/redis/redis.conf || echo 'maxmemory-policy noeviction' >> /etc/redis/redis.conf
systemctl enable redis-server
systemctl restart redis-server

echo "[3/5] Installing Bun for ${APP_USER}..."
if ! sudo -u "$APP_USER" bash -lc 'command -v bun' >/dev/null 2>&1; then
  sudo -u "$APP_USER" bash -lc 'curl -fsSL https://bun.sh/install | bash'
fi
BUN_BIN="/home/${APP_USER}/.bun/bin/bun"
if [ -x "$BUN_BIN" ]; then
  ln -sf "$BUN_BIN" /usr/local/bin/bun
fi

echo "[4/5] Configuring Caddy automatic HTTPS for ${DOMAIN}..."
cat >/etc/caddy/Caddyfile <<EOF
${DOMAIN} {
  encode zstd gzip
  reverse_proxy 127.0.0.1:4000 {
    flush_interval -1
  }
}
EOF
systemctl enable caddy
systemctl reload caddy || systemctl restart caddy

echo "[5/5] Installing venddly.service systemd unit..."
mkdir -p "$APP_DIR"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

cat >/etc/systemd/system/venddly.service <<EOF
[Unit]
Description=Venddly Backend (API + Workers + WhatsApp Fleet)
After=network-online.target redis-server.service
Wants=network-online.target

[Service]
Type=simple
User=${APP_USER}
WorkingDirectory=${APP_DIR}
EnvironmentFile=${APP_DIR}/.env
Environment=NODE_ENV=production
Environment=APP_MODE=all
Environment=PORT=4000
ExecStart=/usr/local/bin/bun run apps/api/src/index.ts
Restart=always
RestartSec=3
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable venddly.service

echo ""
echo "============================================================"
echo "Venddly VM base setup complete!"
echo "Next steps:"
echo "  1. Clone/copy repo into ${APP_DIR} and place production .env in ${APP_DIR}/.env"
echo "  2. Run: cd ${APP_DIR} && bun install && bun run db:generate"
echo "  3. Start service: sudo systemctl start venddly && sudo journalctl -u venddly -f"
echo "  4. Verify HTTPS: curl https://${DOMAIN}/health"
echo "============================================================"
