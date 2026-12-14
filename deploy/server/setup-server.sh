#!/usr/bin/env bash
# Prepares a fresh Ubuntu server (22.04 or 24.04) for Docker apps behind Traefik.
# Safe to run again: every step checks what is already there.
#
#   sudo ADMIN_USER=deploy SSH_PUBLIC_KEY="ssh-ed25519 AAAA... you@laptop" bash setup-server.sh
#
# Also works as cloud-init "user data" (paste the file and fill in the
# variables below). See docs/deploy-fresh-vps.md.
set -euo pipefail

# --- Settings ---------------------------------------------------------------
ADMIN_USER="${ADMIN_USER:-}"            # login user, gets sudo and docker
SSH_PUBLIC_KEY="${SSH_PUBLIC_KEY:-}"    # your public key (one line)
SWAP_SIZE="${SWAP_SIZE:-4G}"            # building Next.js needs memory
TIMEZONE="${TIMEZONE:-Europe/Berlin}"
PROXY_NETWORK="${PROXY_NETWORK:-web}"   # shared network of Traefik and the apps
# ----------------------------------------------------------------------------

log() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
fail() { printf '\033[1;31mError: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || fail "run as root (sudo bash setup-server.sh)"
[ -n "$ADMIN_USER" ] || fail "set ADMIN_USER"
[ -n "$SSH_PUBLIC_KEY" ] || fail "set SSH_PUBLIC_KEY"
# shellcheck source=/dev/null
. /etc/os-release
[ "$ID" = "ubuntu" ] || fail "made for Ubuntu, found $ID"

export DEBIAN_FRONTEND=noninteractive

log "System packages"
apt-get update -q
apt-get upgrade -yq
apt-get install -yq ca-certificates curl gnupg git ufw fail2ban \
  unattended-upgrades apt-listchanges
timedatectl set-timezone "$TIMEZONE"

log "Admin user $ADMIN_USER"
if ! id "$ADMIN_USER" >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$ADMIN_USER"
fi
usermod -aG sudo "$ADMIN_USER"
home="$(getent passwd "$ADMIN_USER" | cut -d: -f6)"
install -d -m 700 -o "$ADMIN_USER" -g "$ADMIN_USER" "$home/.ssh"
keys="$home/.ssh/authorized_keys"
touch "$keys"
grep -qxF "$SSH_PUBLIC_KEY" "$keys" || echo "$SSH_PUBLIC_KEY" >>"$keys"
chown "$ADMIN_USER:$ADMIN_USER" "$keys"
chmod 600 "$keys"
# sudo asks for a password. Without one set, sudo cannot be used.
if passwd -S "$ADMIN_USER" | awk '{exit $2 == "P" ? 0 : 1}'; then
  :
elif [ -t 0 ]; then
  echo "Choose a sudo password for $ADMIN_USER:"
  passwd "$ADMIN_USER"
else
  echo "No password for $ADMIN_USER yet: run 'passwd $ADMIN_USER' as root."
fi

log "SSH: keys only, no root login"
# Only lock the door once the key is in place
[ -s "$keys" ] || fail "$keys is empty, keeping password login"
# sshd keeps the first value it reads: this file has to sort before others such
# as 50-cloud-init.conf, which turns password login on at some providers
cat >/etc/ssh/sshd_config.d/00-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
EOF
# With socket activation (Ubuntu 24.04) ssh.service may not be running yet, for
# example under cloud-init. sshd -t then needs this directory, and there is
# nothing to reload: the next connection reads the new config.
mkdir -p /run/sshd
sshd -t
systemctl try-reload-or-restart ssh

log "Firewall: SSH, HTTP, HTTPS"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

log "Automatic security updates"
cat >/etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF

log "fail2ban for SSH"
cat >/etc/fail2ban/jail.d/sshd.local <<'EOF'
[sshd]
enabled = true
maxretry = 5
bantime = 1h
EOF
systemctl enable --now fail2ban
systemctl restart fail2ban

log "Swap ($SWAP_SIZE)"
if ! swapon --show | grep -q .; then
  fallocate -l "$SWAP_SIZE" /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >>/etc/fstab
fi
sysctl -q -w vm.swappiness=10
echo 'vm.swappiness=10' >/etc/sysctl.d/99-swappiness.conf

log "Docker"
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
    -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    >/etc/apt/sources.list.d/docker.list
  apt-get update -q
  apt-get install -yq docker-ce docker-ce-cli containerd.io \
    docker-buildx-plugin docker-compose-plugin
fi
# Container logs must not fill the disk
if [ ! -f /etc/docker/daemon.json ]; then
  cat >/etc/docker/daemon.json <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
EOF
  systemctl restart docker
fi
systemctl enable --now docker
usermod -aG docker "$ADMIN_USER"

log "Docker network '$PROXY_NETWORK'"
docker network inspect "$PROXY_NETWORK" >/dev/null 2>&1 ||
  docker network create "$PROXY_NETWORK"

log "Done"
cat <<EOF
Next steps (docs/deploy-fresh-vps.md):
  1. In a NEW terminal, check the login: ssh $ADMIN_USER@<server-ip>
     Keep this session open until that works.
  2. Start Traefik (deploy/traefik), then the app.
EOF
