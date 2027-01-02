#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────
# Dakwah-Lens · production deploy script.
#
# Triggered by GitHub Actions (`.github/workflows/deploy.yml`) via SSH:
#   ssh deploy@dakwah-lens.id 'bash /srv/dakwah-lens/repo/deploy/deploy.sh'
#
# Safe to re-run: every step is idempotent. On failure, the running
# stack stays up — we only swap containers once the new build + DB
# migrations succeed.
#
# Stages:
#   1. Sync source            (git fetch + reset to origin/main)
#   2. Build images           (web + api, cached layers)
#   3. Start data services    (postgres, qdrant, redis)
#   4. Run Alembic migrations (on the api image; aborts the deploy
#      if any migration fails)
#      (4.8: the website's own files go where Caddy sends them)
#   5. Roll the app services  (web, api, worker, beat) — Docker does
#      this in-place, briefly serving the old then the new
#   6. Prune dangling images  (frees disk from build artifacts)
#   7. Health probe           (curl localhost:3000 and :8000)
# ─────────────────────────────────────────────────────────────────

set -euo pipefail

REPO_DIR=/srv/dakwah-lens/repo
COMPOSE="docker compose --env-file ${REPO_DIR}/.env -f ${REPO_DIR}/docker-compose.prod.yml"
LOG_TAG="[deploy $(date -u +%Y-%m-%dT%H:%M:%SZ)]"

say() { echo "$LOG_TAG $*"; }

cd "$REPO_DIR"

# Serialisation: callers run this script under
#   flock -w 1800 /srv/dakwah-lens/.deploy.lock …
# (deploy.yml; the /belajar module deploy, rollback.yml and the weekly
# base-image refresh take the same lock). Do NOT take the lock in here as
# well: flock locks belong to the open file description, so a second
# `flock` on a new fd would wait on the caller's lock — a 30-min deadlock.

# 1. Source sync ──────────────────────────────────────────────
say "▶ git sync"
# `--ff-only` would refuse a force-push from main — we want to mirror
# whatever main is. `fetch` + `reset --hard` is the right idiom here:
# the VM doesn't author commits, it just deploys what's on origin/main.
git fetch --quiet origin main
git reset --hard origin/main
say "   at $(git rev-parse --short HEAD): $(git log -1 --pretty=%s)"

# 1.3 Ensure shared volume dirs exist + writable by the container user
# The web/api/worker containers all run as UID 1001 (web=nextjs:nogroup,
# api/worker=app:app). The bind-mounted host dir must match — otherwise
# uploads fail with EACCES at mkdir time.
#
# Why we don't `sudo chown -R` to fix wrong ownership: the deploy user's
# sudoers whitelist covers `install -d`, `chown` on /etc/caddy, and
# `systemctl reload caddy` — but NOT generic `chown -R`. A wrong-owned
# leftover dir (typically created by docker-compose when the bind mount
# pointed at a missing host path) gets handled by rmdir + recreate. The
# rmdir works without sudo because the deploy user owns the parent
# `/srv/dakwah-lens/data/`. Only safe when the dir is empty.
fix_volume_dir() {
  local dir="$1"
  if [[ ! -d "$dir" ]]; then
    say "▶ creating $dir"
    sudo install -d -o 1001 -g 1001 -m 755 "$dir"
    return
  fi
  if [[ "$(stat -c %u "$dir")" == "1001" ]]; then
    return  # already 1001-owned, nothing to do
  fi
  if [[ -z "$(ls -A "$dir" 2>/dev/null)" ]]; then
    say "▶ recreating $dir (wrong-owned but empty)"
    rmdir "$dir"
    sudo install -d -o 1001 -g 1001 -m 755 "$dir"
  else
    say "▶ chowning $dir to 1001:1001 (non-empty)"
    sudo chown -R 1001:1001 "$dir"
  fi
}

fix_volume_dir /srv/dakwah-lens/data/attachments
# Admin-uploaded flyer assets — same pattern, dir lives under the
# `uploads/` subpath the admin actions write to.
fix_volume_dir /srv/dakwah-lens/data/flyer-assets-uploads
# User-uploaded flyer images (POST /flyers/new "Unggah Gambar" tab).
fix_volume_dir /srv/dakwah-lens/data/flyer-user-uploads

# 1.5 Sync Caddy config ────────────────────────────────────────
# Caddyfile lives in deploy/ inside the repo so a fresh-VM provision
# automatically gets the right routing. We use `install` (not cp) and
# whitelist this exact invocation in /etc/sudoers.d/deploy so the
# deploy user can write to /etc/caddy/ without full sudo.
if ! cmp -s "$REPO_DIR/deploy/Caddyfile" /etc/caddy/Caddyfile 2>/dev/null; then
  say "▶ caddy: applying updated Caddyfile + reload"
  sudo install -m 644 -o root -g root "$REPO_DIR/deploy/Caddyfile" /etc/caddy/Caddyfile
  sudo systemctl reload caddy
else
  say "   caddy config unchanged"
fi

# 1.7 Stop beat EARLY ──────────────────────────────────────────
# Halt the scheduler before we touch images, so no new tasks fire
# mid-deploy. We learned the hard way (2026-05-20) that a deploy that
# restarts the worker while beat is fanning out trending overlay
# tasks loses 8+ in-flight scrapes. Stopping beat first means the
# worker only has whatever's currently in Redis to drain, no
# moving target. Beat resumes in step 5 with its persistent schedule
# DB so missed fires catch up on the next tick.
if docker inspect dakwah-lens-beat-1 >/dev/null 2>&1; then
  say "▶ stopping beat (no new task dispatches during deploy)"
  $COMPOSE stop beat
else
  say "   beat not running yet — first deploy, skipping stop"
fi

# 2. Build images ─────────────────────────────────────────────
say "▶ docker build (this may take 3–8 min on first run)"
# Build WITHOUT --pull. Refreshing base images (node:22-alpine,
# python:3.12-slim) over the VM's slow Docker Hub egress was adding
# 5–10 min to every deploy. Instead, `deploy/refresh-base-images.sh`
# pulls + rebuilds weekly via cron — security patches still land, just
# on a separate cadence from app deploys. Run that script manually
# after deploying a Dockerfile change that bumps a base-image tag.
#
# Build ALL services — worker and beat reuse api/Dockerfile but
# compose tags each service's image separately. If we built only web+api
# the worker image would stale-out and silently run old code after
# `up -d` reused the existing image. (We learned this the hard way:
# scraper fixes landed in api but worker kept the asyncio loop bug.)
$COMPOSE build web api worker beat

# 3. Bring up data services so step 4 has something to migrate against ──
say "▶ starting postgres/qdrant/redis (idempotent if already up)"
$COMPOSE up -d postgres qdrant redis

# Wait for Postgres to be ready before migrating. Compose's healthcheck
# is reliable but `depends_on: condition: service_healthy` only fires
# when starting dependents — we're skipping straight to migrations so
# the explicit wait makes the timing deterministic.
say "▶ waiting for postgres"
for i in {1..30}; do
  if $COMPOSE exec -T postgres pg_isready -U "$(grep ^POSTGRES_USER "$REPO_DIR/.env" | cut -d= -f2)" -q; then
    say "   postgres ready"
    break
  fi
  sleep 2
  if [[ $i -eq 30 ]]; then
    say "   postgres failed to become ready — aborting"
    exit 1
  fi
done

# 4. Migrations ───────────────────────────────────────────────
# `--rm` so the migration container doesn't linger as a stopped artifact.
# The api image already has `alembic` installed (it's in pyproject deps)
# and `/app` is the workdir, where `alembic.ini` lives. If a migration
# raises, alembic exits non-zero and `set -e` aborts the script before
# we touch app containers — the old version keeps serving.
say "▶ alembic upgrade head"
$COMPOSE run --rm api alembic upgrade head

# 4.5 Wait for worker queue to drain ─────────────────────────
# Beat has been stopped since step 1.7 so no new tasks are being
# dispatched. Now give whatever was already in Redis a chance to
# finish before we restart the worker. With `task_acks_late=True`
# + `worker_prefetch_multiplier=1` (set in celery_app.py) any task
# we DO interrupt gets re-queued, so this drain wait is "best effort
# to avoid re-runs" rather than "load-bearing for correctness". Cap
# at 5min so a stuck task doesn't block the deploy forever.
say "▶ draining worker queue (max 5min)"
for i in {1..30}; do
  depth=$(docker exec dakwah-lens-redis-1 redis-cli LLEN celery 2>/dev/null || echo "0")
  if [[ "$depth" == "0" ]]; then
    say "   queue empty after ${i}0s"
    break
  fi
  say "   queue depth: $depth — waiting…"
  sleep 10
  if [[ $i -eq 30 ]]; then
    say "   ⚠ queue still has $depth tasks after 5min — proceeding anyway (acks_late will re-queue interrupted ones)"
  fi
done

# 4.8 The website's own files for Caddy ───────────────────────
# Before the containers change, so a page of the new version never asks for
# a file that is not there yet. Not worth stopping an update for: without it
# the website program sends them, as it did until January 2027.
say "▶ page files for Caddy"
bash "$REPO_DIR/deploy/web-static.sh" dakwah-lens-web \
  || say "   ⚠ not copied — the website program sends them itself"

# 5. Roll the app services ────────────────────────────────────
say "▶ rolling web/api/worker/beat"
# `--remove-orphans` cleans up containers from services that were
# renamed or removed in the compose file — keeps the running set
# matching declared set without us having to remember. Beat is
# restored here after being stopped in step 1.7; its persistent
# schedule DB makes the catch-up logic fire any missed cron ticks.
$COMPOSE up -d --remove-orphans web api worker beat

# 6. Prune ─────────────────────────────────────────────────────
# Only dangling images (no tag, replaced by newer build). Keeps disk
# usage bounded — without this, every deploy leaves the previous
# version's layers behind. `-f` skips the prompt.
say "▶ pruning dangling images"
docker image prune -f >/dev/null

# 7. Health probe ─────────────────────────────────────────────
say "▶ health checks"
sleep 6
WEB_STATUS=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000 || echo "fail")
API_STATUS=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/health || echo "fail")
say "   web=$WEB_STATUS  api=$API_STATUS"
if [[ "$WEB_STATUS" != "200" && "$WEB_STATUS" != "307" ]]; then
  say "   ⚠ web health probe non-2xx — check 'docker compose logs web'"
fi
if [[ "$API_STATUS" != "200" ]]; then
  say "   ⚠ api health probe non-2xx — check 'docker compose logs api'"
fi

# A page can answer 200 and still be unreadable (2 January 2027: compressed twice, so browsers showed
# the packed bytes). Read it the way a browser does, twice: the second one comes from the pages kept ready.
for _ in 1 2; do
  curl -s --compressed -m 30 -H 'Accept: text/html' -o /tmp/dakwah-page-probe http://127.0.0.1:3000/id || true
  if ! head -c 200 /tmp/dakwah-page-probe | grep -aqi '<!doctype html'; then
    say "✗ the front page is not readable text. Quick way out: READY_PAGES=off in .env, then restart web"
    exit 1
  fi
done

say "✓ deploy finished"
