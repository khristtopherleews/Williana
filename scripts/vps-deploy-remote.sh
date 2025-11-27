#!/bin/bash
set -euo pipefail

# VPS deploy helper
# Uso (na VPS):
#   sudo bash vps-deploy-remote.sh [--force]
# Ou passar variáveis de ambiente: REPO_URL, BRANCH, REPO_DIR, SITE_DIR

REPO_URL="${REPO_URL:-}"
BRANCH="${BRANCH:-main}"
REPO_DIR="${REPO_DIR:-/var/www/wmlocacao_repo}"
SITE_DIR="${SITE_DIR:-/var/www/wmlocacao}"
FORCE=0

for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
  esac
done

echo "VPS deploy helper"
echo "Repo: $REPO_URL"
echo "Branch: $BRANCH"
echo "Repo dir: $REPO_DIR"
echo "Site dir: $SITE_DIR"

# checks
command -v git >/dev/null 2>&1 || { echo "git not installed" >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "npm not installed" >&2; exit 1; }

# Check ports 80 and 443
echo "Checking ports 80 and 443 for processes..."
if command -v ss >/dev/null 2>&1; then
  ss -ltnp | grep -E ":80 |:443 " || true
else
  netstat -ltnp 2>/dev/null | grep -E ":80 |:443 " || true
fi

if [ $FORCE -ne 1 ]; then
  echo "If any process above is using ports 80 or 443, stop them or run with --force to proceed." 
  echo "To continue regardless of port usage: sudo bash vps-deploy-remote.sh --force"
fi

if [ $FORCE -ne 1 ] && ( (command -v ss >/dev/null 2>&1 && ss -ltnp | grep -E ":80 |:443 " >/dev/null) || (command -v netstat >/dev/null 2>&1 && netstat -ltnp 2>/dev/null | grep -E ":80 |:443 " >/dev/null) ); then
  echo "Port conflict detected. Aborting. Use --force to override after verifying." >&2
  exit 2
fi

# If REPO_URL not provided, try to read from existing repo
if [ -z "$REPO_URL" ]; then
  if [ -d "$REPO_DIR/.git" ]; then
    REPO_URL=$(git -C "$REPO_DIR" remote get-url origin 2>/dev/null || true)
  fi
fi
if [ -z "$REPO_URL" ]; then
  REPO_URL="https://github.com/khristtopherleews/WM-Locacao.git"
fi

# Clone or update repo
if [ ! -d "$REPO_DIR/.git" ]; then
  echo "Cloning repo into $REPO_DIR"
  rm -rf "$REPO_DIR"
  git clone "$REPO_URL" "$REPO_DIR"
fi

cd "$REPO_DIR"
git fetch --all --prune
git checkout "$BRANCH"
git reset --hard "origin/$BRANCH"
git clean -fd

echo "Installing dependencies (npm ci)..."
npm ci --silent

echo "Building (npm run build)..."
npm run build --silent

# Ensure site dir exists
sudo mkdir -p "$SITE_DIR"

# Backup existing site
backup_date=$(date +"%Y%m%d-%H%M%S")
echo "Creating backup at $SITE_DIR/backup-$backup_date.tar.gz"
sudo tar -C "$SITE_DIR" -czf "$SITE_DIR/backup-$backup_date.tar.gz" . || true

echo "Deploying build to $SITE_DIR"
sudo find "$SITE_DIR" -maxdepth 1 -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' \) -delete || true
sudo rm -rf "$SITE_DIR/assets" || true
sudo cp -r "$REPO_DIR/dist/"* "$SITE_DIR/"
sudo chown -R www-data:www-data "$SITE_DIR" || true

if [ -f "$REPO_DIR/nginx_config" ]; then
  echo "Installing nginx_config from repo"
  sudo cp "$REPO_DIR/nginx_config" /etc/nginx/sites-available/wmlocacao
  sudo ln -sf /etc/nginx/sites-available/wmlocacao /etc/nginx/sites-enabled/wmlocacao
fi

echo "Testing nginx config"
sudo nginx -t || true

echo "Reloading nginx"
sudo systemctl reload nginx || true

echo "Deploy complete"
