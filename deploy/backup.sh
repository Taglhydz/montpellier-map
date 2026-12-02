#!/usr/bin/env bash
# Daily backup of Montpellier Map (database + photos), to run from cron on the server:
#   15 3 * * * /opt/montpellier-map/deploy/backup.sh >> /opt/montpellier-map/data/backups/backup.log 2>&1
#
# Creates data/backups/montpellier-map-<date>.tar.gz and deletes the archives older than
# KEEP_DAYS days (30 by default).
set -euo pipefail

cd "$(dirname "$0")/.."
KEEP_DAYS="${KEEP_DAYS:-30}"
STAMP="$(date +%Y-%m-%d_%H%M)"
BACKUPS="data/backups"

mkdir -p "$BACKUPS"

# 1. Consistent copy of the database, made by the app's container while it keeps running.
docker compose exec -T app node scripts/backup-db.ts "/data/backups/db-$STAMP.db"

# 2. One archive with that copy and the photos (the photo folder appears with the first photo).
contents=("backups/db-$STAMP.db")
if [ -d data/uploads ]; then contents+=(uploads); fi
tar -czf "$BACKUPS/montpellier-map-$STAMP.tar.gz" -C data "${contents[@]}"
rm -f "$BACKUPS/db-$STAMP.db"

# 3. Rotation.
find "$BACKUPS" -name 'montpellier-map-*.tar.gz' -mtime "+$KEEP_DAYS" -delete

echo "$(date -Is) Sauvegarde OK : $BACKUPS/montpellier-map-$STAMP.tar.gz"
