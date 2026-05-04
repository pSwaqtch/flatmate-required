#!/bin/bash
set -e

APP_DIR="/var/www/flatmate"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="$APP_DIR/backups"
RETENTION_DAYS=7

mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting database backup..."

cd "$APP_DIR"

docker compose exec -T postgres pg_dump -U flatmate flatmate | gzip > "$BACKUP_DIR/db_$TIMESTAMP.sql.gz"

find "$BACKUP_DIR" -name "db_*.sql.gz" -mtime +$RETENTION_DAYS -delete

echo "[$(date)] Backup complete: db_$TIMESTAMP.sql.gz"

# Optional: Push to external storage (Cloudflare R2, S3, etc.)
# rclone copy "$BACKUP_DIR/db_$TIMESTAMP.sql.gz" r2:flatmate-backups/