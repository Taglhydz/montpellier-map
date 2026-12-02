#!/usr/bin/env bash
# Installs the latest image published by GitHub Actions, if there is a new one.
# Run by cron on the server, e.g. every 10 minutes:
#   */10 * * * * /opt/montpellier-map/deploy/update.sh >> /opt/montpellier-map/data/update.log 2>&1
#
# `docker compose up -d` only recreates the container when the image actually changed:
# most runs do nothing.
set -euo pipefail

cd "$(dirname "$0")/.."

before="$(docker compose images --quiet app 2>/dev/null || true)"
docker compose pull --quiet app
docker compose up -d app
after="$(docker compose images --quiet app)"

if [ "$before" != "$after" ]; then
	echo "$(date -Is) Nouvelle version installée ($after)"
	# Old images take disk space: remove the ones no container uses anymore.
	docker image prune -f > /dev/null
fi
