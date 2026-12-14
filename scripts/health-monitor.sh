#!/usr/bin/env bash
# ==============================================================================
# JB Automation Portal — Proactive Health & DB Monitor (RHEL 8/9)
# Checks /api/health and sends webhook/syslog alert on outage + recovery.
# ==============================================================================
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/apps/Late-Sitting-Holiday-Night-Duty}"
ENV_FILE="${ENV_FILE:-$APP_DIR/.env}"

if [[ -z "${ERROR_WEBHOOK_URL:-}" && -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

HEALTH_CHECK_URL="${HEALTH_CHECK_URL:-http://127.0.0.1:3000/api/health}"
STATE_FILE="${HEALTH_STATE_FILE:-/tmp/jb_portal_health.state}"
LOG_FILE="${HEALTH_LOG_FILE:-/var/log/jb-portal-health.log}"

timestamp="$(date -Is)"
http_code="000"
body=""

if response="$(curl -sS --max-time 10 -w "\n%{http_code}" "$HEALTH_CHECK_URL" 2>&1)"; then
  http_code="$(printf "%s" "$response" | tail -n1)"
  body="$(printf "%s" "$response" | sed '$d')"
fi

is_ok=0
if [[ "$http_code" == "200" ]] && printf "%s" "$body" | grep -q '"db":true'; then
  is_ok=1
fi

prev_state="UP"
if [[ -f "$STATE_FILE" ]]; then
  prev_state="$(cat "$STATE_FILE")"
fi

send_alert() {
  local title="$1"
  local message="$2"
  logger -t jb-portal-health "$title: $message" || true
  printf "[%s] %s: %s\n" "$timestamp" "$title" "$message" >> "$LOG_FILE" 2>/dev/null || true
  if [[ -n "${ERROR_WEBHOOK_URL:-}" ]]; then
    curl -sS --max-time 10 -X POST -H "Content-Type: application/json" \
      -d "{\"text\":\"[$title] $message\"}" \
      "$ERROR_WEBHOOK_URL" >/dev/null || true
  fi
}

if [[ "$is_ok" -eq 1 ]]; then
  if [[ "$prev_state" != "UP" ]]; then
    echo "UP" > "$STATE_FILE"
    send_alert "RECOVERED" "JB Automation Portal & PostgreSQL healthy on $(hostname) (HTTP 200)"
  fi
  exit 0
else
  if [[ "$prev_state" != "DOWN" ]]; then
    echo "DOWN" > "$STATE_FILE"
    send_alert "ALERT-DOWN" "JB Automation Portal health check failed on $(hostname) (HTTP=$http_code)"
  else
    printf "[%s] STILL-DOWN: HTTP=%s\n" "$timestamp" "$http_code" >> "$LOG_FILE" 2>/dev/null || true
  fi
  exit 1
fi
