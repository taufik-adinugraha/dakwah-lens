#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────
# Puts the website's own files (scripts, styles, fonts, the pictures of the sky pages) on disk, where
# Caddy sends them itself (`@web_static` in deploy/Caddyfile) instead of asking the website program.
#
#   bash deploy/web-static.sh [image]        default image: dakwah-lens-web
#
# Why: a first visit to the home page asks for about 58 of these files. Sent by Node they cost the
# server far more than the page itself, which is kept ready (6 ms, 1 Jan 2027).
#
# deploy.sh runs this after the new image is built and BEFORE the containers change, so a page of the
# new version never asks for a file that is not there yet. Nothing depends on it: a file that is not on
# disk is still answered by the website program, so a failure here, a rollback or a fresh server only
# means "as slow as before".
#
# The files of earlier versions stay for 30 days: somebody who has a page open during an update still
# gets its scripts.
# ─────────────────────────────────────────────────────────────────
set -euo pipefail
umask 022   # Caddy runs as another user and must be able to read all of it

IMAGE="${1:-dakwah-lens-web}"
DEST="${WEB_STATIC_DIR:-/srv/dakwah-lens/data/web-static}"
KEEP_DAYS=30
PICTURES=(langit atlas-globe)

mkdir -p "$DEST/_next/static"
chmod 755 "$DEST" "$DEST/_next" "$DEST/_next/static"
new="$(mktemp -d "${DEST}.new.XXXXXX")"
box=""
clean() {
  rm -rf "$new"
  [[ -z "$box" ]] || docker rm "$box" >/dev/null 2>&1 || true
}
trap clean EXIT

# A container that is made but never started: only its files are needed.
box="$(docker create "$IMAGE")"
docker cp -q "$box:/app/.next/static" "$new/static"
for p in "${PICTURES[@]}"; do docker cp -q "$box:/app/public/$p" "$new/$p"; done
[[ -n "$(find "$new/static/chunks" -name '*.js' -print -quit)" ]] || { echo "no scripts in $IMAGE"; exit 1; }

# Made small once, here, instead of for every visitor. (.br comes ready in the image, see web/Dockerfile.)
find "$new" -type f \( -name '*.js' -o -name '*.css' -o -name '*.json' -o -name '*.svg' \) -size +1k -exec gzip -9 -n -k -f {} +

# rsync writes beside the file and renames it, so nobody is ever sent half a file.
# Scripts and styles: added to what is there. A name belongs to one content for good.
rsync -r --checksum "$new/static/" "$DEST/_next/static/"
(cd "$new/static" && find . -type f -print0) | (cd "$DEST/_next/static" && xargs -0 touch)
find "$DEST/_next/static" -type f -mtime +"$KEEP_DAYS" -delete
find "$DEST/_next/static" -mindepth 1 -type d -empty -delete
# Pictures keep their name when they are replaced: an exact copy.
for p in "${PICTURES[@]}"; do rsync -r --checksum --delete "$new/$p/" "$DEST/$p/"; done

echo "page files for Caddy: $(find "$DEST" -type f | wc -l | tr -d ' ') files, $(du -sh "$DEST" | cut -f1)"
