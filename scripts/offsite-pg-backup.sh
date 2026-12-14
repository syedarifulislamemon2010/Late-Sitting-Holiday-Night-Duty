#!/usr/bin/env bash
# ==============================================================================
# JB Automation Portal — Offsite PostgreSQL Backup Script (RHEL 8/9)
# Zero-secret template: configure credentials via environment / .env
# ==============================================================================
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/apps/Late-Sitting-Holiday-Night-Duty}"
ENV_FILE="${ENV_FILE:-$APP_DIR/.env}"

if [[ -z "${DATABASE_URL:-}" && -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "[ERROR] DATABASE_URL is not set." >&2
  exit 1
fi

BACKUP_DIR="${BACKUP_DIR:-/var/backups/postgres}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
OFFSITE_MOUNT_DIR="${OFFSITE_MOUNT_DIR:-}"      # e.g. /mnt/nas-backup/jb-portal
OFFSITE_RSYNC_TARGET="${OFFSITE_RSYNC_TARGET:-}" # e.g. backupuser@<backup-host>:/backups/jb-portal
TIMESTAMP="$(date +"%Y%m%d_%H%M%S")"
BACKUP_FILE="$BACKUP_DIR/duty_portal_${TIMESTAMP}.dump"
CHECKSUM_FILE="${BACKUP_FILE}.sha256"

mkdir -p "$BACKUP_DIR"

notify_webhook() {
  local level="$1"
  local msg="$2"
  if [[ -n "${ERROR_WEBHOOK_URL:-}" ]]; then
    curl -sS -X POST -H "Content-Type: application/json" \
      -d "{\"text\":\"[JB Portal Backup][$level] $msg\"}" \
      "$ERROR_WEBHOOK_URL" >/dev/null || true
  fi
}

echo "[$(date -Is)] Starting pg_dump -> $BACKUP_FILE"
if ! pg_dump "$DATABASE_URL" -Fc -f "$BACKUP_FILE"; then
  notify_webhook "CRITICAL" "pg_dump failed on $(hostname)"
  exit 1
fi

# Verify custom-format archive readability before offsite transfer
if ! pg_restore --list "$BACKUP_FILE" >/dev/null 2>&1; then
  notify_webhook "CRITICAL" "Backup archive integrity check failed: $BACKUP_FILE"
  exit 1
fi

sha256sum "$BACKUP_FILE" > "$CHECKSUM_FILE"
chmod 600 "$BACKUP_FILE" "$CHECKSUM_FILE"

if [[ -n "$OFFSITE_MOUNT_DIR" ]]; then
  mkdir -p "$OFFSITE_MOUNT_DIR"
  cp -p "$BACKUP_FILE" "$CHECKSUM_FILE" "$OFFSITE_MOUNT_DIR/"
  echo "[$(date -Is)] Copied backup to mounted offsite directory: $OFFSITE_MOUNT_DIR"
fi

if [[ -n "$OFFSITE_RSYNC_TARGET" ]]; then
  rsync -az --timeout=60 "$BACKUP_FILE" "$CHECKSUM_FILE" "$OFFSITE_RSYNC_TARGET/"
  echo "[$(date -Is)] Synced backup via rsync to offsite target"
fi

# Prune local backups older than retention period
find "$BACKUP_DIR" -type f \( -name "duty_portal_*.dump" -o -name "duty_portal_*.dump.sha256" \) -mtime +"$RETENTION_DAYS" -delete
echo "[$(date -Is)] Backup completed and verified successfully."
