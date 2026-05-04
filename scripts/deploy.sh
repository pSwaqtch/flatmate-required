#!/bin/bash
set -e

APP_DIR="/var/www/flatmate"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="$APP_DIR/backups"
RETENTION_DAYS=7

mkdir -p "$BACKUP_DIR"

cd "$APP_DIR"

echo "[$(date)] Starting deployment..."

# Pull latest code
git fetch origin main
git pull origin main

# Build image
docker compose build app

# Run migrations
docker compose exec -T app npx pg-migrate -f database.json deploy || true

# Restart app
docker compose up -d app

echo "[$(date)] Deployment complete"

# Cleanup old images
docker image prune -f