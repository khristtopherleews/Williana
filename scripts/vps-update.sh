#!/bin/bash
set -euo pipefail

# Script to update the site on the VPS by pulling from GitHub, building and
# deploying the `dist` output to the public site directory.
# Usage (on the VPS):
#   sudo REPO_URL="https://github.com/owner/repo.git" BRANCH=main bash ./vps-update.sh

REPO_URL="${REPO_URL:-}"
BRANCH="${BRANCH:-main}"
REPO_DIR="${REPO_DIR:-/var/www/wmlocacao_repo}"
SITE_DIR="${SITE_DIR:-/var/www/wmlocacao}"
NGINX_CONFIG_REL="nginx_config"

echo "== VPS update script =="
echo "Repo: ${REPO_URL}"
echo "Branch: ${BRANCH}"
echo "Repo dir: ${REPO_DIR}"
echo "Site dir: ${SITE_DIR}"

# Ensure git and node are installed
if ! command -v git >/dev/null 2>&1; then
  echo "git not found, please install git" >&2
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "npm not found, please install Node.js and npm" >&2
  exit 1
fi

# If REPO_URL not provided, try to read from existing repo (if present)
if [ -z "${REPO_URL}" ]; then
  if [ -d "${REPO_DIR}/.git" ]; then
    REPO_URL=$(git -C "${REPO_DIR}" remote get-url origin 2>/dev/null || true)
  fi
fi

# Fallback to this repo if still empty
if [ -z "${REPO_URL}" ]; then
  REPO_URL="https://github.com/khristtopherleews/WM-Locacao.git"
fi

# Clone if needed
if [ ! -d "${REPO_DIR}/.git" ]; then
  echo "Cloning repository to ${REPO_DIR}..."
  rm -rf "${REPO_DIR}"
  git clone "${REPO_URL}" "${REPO_DIR}"
fi

cd "${REPO_DIR}"
echo "Fetching latest..."
git fetch --all --prune
git checkout "${BRANCH}"
git reset --hard "origin/${BRANCH}"
git clean -fd

echo "Installing dependencies..."
npm ci --silent

echo "Building..."
npm run build --silent

# Make sure site dir exists
sudo mkdir -p "${SITE_DIR}"

# Backup current site
backup_date=$(date +"%Y%m%d-%H%M%S")
echo "Creating backup of current site to ${SITE_DIR}/backup-${backup_date}.tar.gz"
sudo tar -C "${SITE_DIR}" -czf "${SITE_DIR}/backup-${backup_date}.tar.gz" . || true

echo "Deploying new build to ${SITE_DIR}..."
# Remove old static files (but keep backups and configs)
sudo find "${SITE_DIR}" -maxdepth 1 -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' \) -delete || true
sudo rm -rf "${SITE_DIR}/assets" || true

# Copy new files
sudo cp -r "${REPO_DIR}/dist/"* "${SITE_DIR}/"
sudo chown -R www-data:www-data "${SITE_DIR}" || true

# If repo includes `nginx_config` at repo root, install it
if [ -f "${REPO_DIR}/${NGINX_CONFIG_REL}" ]; then
  echo "Updating nginx config from repo..."
  sudo cp "${REPO_DIR}/${NGINX_CONFIG_REL}" /etc/nginx/sites-available/wmlocacao
  sudo ln -sf /etc/nginx/sites-available/wmlocacao /etc/nginx/sites-enabled/wmlocacao
fi

echo "Testing nginx configuration..."
sudo nginx -t

echo "Reloading nginx..."
sudo systemctl reload nginx

echo "== Deploy finished =="
