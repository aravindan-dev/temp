#!/bin/bash
set -euo pipefail

PROJECT_DIR="/opt/projects/Tillo-POS-Software"
LOG_FILE="/var/log/tillo-deploy.log"

log() {
  local timestamp
  timestamp="$(date '+%Y-%m-%d %H:%M:%S')"
  echo "[$timestamp] $*" | tee -a "$LOG_FILE"
}

log "=========================================================="
log "Starting Tillo POS deployment..."
log "=========================================================="

cd "$PROJECT_DIR"

OLD_REV="$(git rev-parse HEAD)"

# Ensure working tree clean
git reset --hard HEAD >> "$LOG_FILE" 2>&1 || true

# Fetch latest changes
git fetch origin main >> "$LOG_FILE" 2>&1
NEW_REV="$(git rev-parse origin/main)"

log "Current commit: $OLD_REV"
log "Target commit:  $NEW_REV"

if [ "$OLD_REV" = "$NEW_REV" ]; then
  log "Already up to date at commit $NEW_REV."
fi

# Pull latest changes
git merge --ff-only origin/main >> "$LOG_FILE" 2>&1 || {
  log "Fast-forward merge failed. Resetting hard to origin/main..."
  git reset --hard origin/main >> "$LOG_FILE" 2>&1
}

# Determine changed files
if [ "$OLD_REV" != "$NEW_REV" ]; then
  CHANGED_FILES="$(git diff --name-only "$OLD_REV" "$NEW_REV")"
else
  CHANGED_FILES="backend/ frontend/ ordering_site/ counter-frontend/ api-dashboard/"
fi

log "Changed files summary:"
echo "$CHANGED_FILES" | head -n 30 >> "$LOG_FILE" || true

NEED_BACKEND=false
NEED_FRONTEND=false
NEED_ORDERING=false
NEED_COUNTER=false
NEED_DASHBOARD=false

if echo "$CHANGED_FILES" | grep -qE '^backend/'; then
  NEED_BACKEND=true
fi
if echo "$CHANGED_FILES" | grep -qE '^frontend/'; then
  NEED_FRONTEND=true
fi
if echo "$CHANGED_FILES" | grep -qE '^ordering_site/'; then
  NEED_ORDERING=true
fi
if echo "$CHANGED_FILES" | grep -qE '^counter-frontend/'; then
  NEED_COUNTER=true
fi
if echo "$CHANGED_FILES" | grep -qE '^api-dashboard/'; then
  NEED_DASHBOARD=true
fi

# If force deploy or nothing matched (e.g. root files changed)
if [ "${FORCE_DEPLOY:-false}" = "true" ]; then
  NEED_BACKEND=true
  NEED_FRONTEND=true
  NEED_ORDERING=true
  NEED_COUNTER=true
  NEED_DASHBOARD=true
fi

# 1. Build Backend if changed
if [ "$NEED_BACKEND" = "true" ]; then
  log "Changes detected in backend. Building Spring Boot jar..."
  cd "$PROJECT_DIR/backend"
  ./mvnw clean package -DskipTests >> "$LOG_FILE" 2>&1
  log "Backend build successful. Restarting tillo-backend.service..."
  systemctl restart tillo-backend.service
  log "tillo-backend.service restarted."
else
  log "No backend changes detected. Skipping backend build."
fi

# 2. Build Ordering Site if changed
if [ "$NEED_ORDERING" = "true" ]; then
  log "Changes detected in ordering_site. Building..."
  cd "$PROJECT_DIR/ordering_site"
  npm run build >> "$LOG_FILE" 2>&1
  log "ordering_site build completed."
else
  log "No ordering_site changes detected."
fi

# 3. Build Admin Frontend if changed
if [ "$NEED_FRONTEND" = "true" ]; then
  log "Changes detected in frontend (admin). Building..."
  cd "$PROJECT_DIR/frontend"
  npm run build >> "$LOG_FILE" 2>&1
  log "frontend build completed."
else
  log "No frontend changes detected."
fi

# 4. Build Counter Frontend if changed
if [ "$NEED_COUNTER" = "true" ]; then
  log "Changes detected in counter-frontend. Building..."
  cd "$PROJECT_DIR/counter-frontend"
  npm run build >> "$LOG_FILE" 2>&1
  log "counter-frontend build completed."
else
  log "No counter-frontend changes detected."
fi

# 5. Build API Dashboard if changed
if [ "$NEED_DASHBOARD" = "true" ]; then
  log "Changes detected in api-dashboard. Building..."
  cd "$PROJECT_DIR/api-dashboard"
  npm run build >> "$LOG_FILE" 2>&1
  log "api-dashboard build completed."
else
  log "No api-dashboard changes detected."
fi

# Reload Nginx if any frontend was rebuilt
if [ "$NEED_ORDERING" = "true" ] || [ "$NEED_FRONTEND" = "true" ] || [ "$NEED_COUNTER" = "true" ] || [ "$NEED_DASHBOARD" = "true" ]; then
  log "Reloading tillo-frontend.service (Nginx)..."
  systemctl reload tillo-frontend.service
  log "Nginx reloaded successfully."
fi

log "Deployment completed successfully for commit $(git rev-parse --short HEAD)!"
log "=========================================================="
