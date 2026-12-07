#!/bin/bash
# First-boot script for the Vanveer game server on a plain Ubuntu 24.04 cloud server in India
# (DigitalOcean Bangalore or AWS Lightsail Mumbai). Paste it as "user data" / "cloud-init" when
# creating the server. It installs Node and Caddy, runs the room server as a service behind Caddy
# (automatic HTTPS for game.vanveer.in), and pulls new server code from GitHub every 2 minutes.
set -eux
export DEBIAN_FRONTEND=noninteractive
DOMAIN=game.vanveer.in
REPO=https://github.com/sapan741/scrapyard-skirmish.git

apt-get update
apt-get install -y ca-certificates curl gnupg git debian-keyring debian-archive-keyring apt-transport-https ufw
# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
# Caddy (reverse proxy with automatic Let's Encrypt certificates)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt-get update && apt-get install -y caddy

# app user and code
id vanveer >/dev/null 2>&1 || useradd --system --create-home --home-dir /opt/vanveer vanveer
sudo -u vanveer git clone --depth 1 "$REPO" /opt/vanveer/app || true
cd /opt/vanveer/app/server && sudo -u vanveer npm ci --omit=dev

cat > /etc/systemd/system/vanveer.service <<UNIT
[Unit]
Description=Vanveer game server
After=network-online.target
[Service]
User=vanveer
WorkingDirectory=/opt/vanveer/app
Environment=NODE_ENV=production PORT=8080 MAX_PER_IP=500 MAX_ROOMS=45
ExecStart=/usr/bin/node server/index.mjs
Restart=always
RestartSec=2
LimitNOFILE=65535
[Install]
WantedBy=multi-user.target
UNIT

# pull new server code from GitHub and restart only when server/ or js/ changed
cat > /opt/vanveer/update.sh <<'UPD'
#!/bin/bash
set -e
cd /opt/vanveer/app
old=$(git rev-parse HEAD)
git fetch --depth 1 origin main -q
new=$(git rev-parse origin/main)
[ "$old" = "$new" ] && exit 0
changed=$(git diff --name-only "$old" "$new" -- server js || echo server)
git reset --hard -q "$new"
if [ -n "$changed" ]; then
  (cd server && npm ci --omit=dev --silent)
  sudo systemctl restart vanveer
fi
UPD
chmod +x /opt/vanveer/update.sh && chown vanveer:vanveer /opt/vanveer/update.sh
echo 'vanveer ALL=(root) NOPASSWD: /usr/bin/systemctl restart vanveer' > /etc/sudoers.d/vanveer
cat > /etc/systemd/system/vanveer-update.service <<UNIT
[Unit]
Description=Pull Vanveer server updates
[Service]
Type=oneshot
User=vanveer
ExecStart=/opt/vanveer/update.sh
UNIT
cat > /etc/systemd/system/vanveer-update.timer <<UNIT
[Unit]
Description=Check GitHub for Vanveer server updates every 2 minutes
[Timer]
OnBootSec=2min
OnUnitActiveSec=2min
[Install]
WantedBy=timers.target
UNIT

cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
  reverse_proxy 127.0.0.1:8080
}
CADDY

# allow more open connections
cat > /etc/sysctl.d/90-vanveer.conf <<SYS
net.core.somaxconn = 4096
fs.file-max = 200000
SYS
sysctl --system

ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
systemctl daemon-reload
systemctl enable --now vanveer vanveer-update.timer
systemctl restart caddy
