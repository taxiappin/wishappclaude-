#!/bin/bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/home/wishapp/backups}"
DB_PATH="${DB_PATH:-/home/wishapp/wishapp/data/wishapp.db}"
KEEP_DAYS=30

mkdir -p "$BACKUP_DIR"
STAMP=$(date +%Y%m%d_%H%M%S)
sqlite3 "$DB_PATH" ".backup $BACKUP_DIR/wishapp_$STAMP.db"
gzip "$BACKUP_DIR/wishapp_$STAMP.db"
echo "Backup: $BACKUP_DIR/wishapp_$STAMP.db.gz"

find "$BACKUP_DIR" -name "wishapp_*.db.gz" -mtime +$KEEP_DAYS -delete
echo "Cleaned backups older than $KEEP_DAYS days"
