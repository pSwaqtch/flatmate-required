#!/bin/bash
# Deploy the app to pswaqtch-cloud (Oracle VM), where www.flatmate-required.com runs since 2026-12-04.
# Run from the Mac: ./scripts/deploy-oracle.sh   (needs `ssh pswaqtch-cloud` over Tailscale)
# Ships the tracked files of this checkout (including uncommitted edits), builds the image on the server
# and restarts the container. Server side: /srv/apps/flatmate-web (docker-compose.yml + .env, see the oracle repo README).
set -euo pipefail
cd "$(dirname "$0")/.."

APP=/srv/apps/flatmate-web
echo "Shipping $(git rev-parse --short HEAD)$(git diff --quiet HEAD || echo '+dirty') ..."
git ls-files -z | COPYFILE_DISABLE=1 tar --no-xattrs --null -czf - -T - | ssh pswaqtch-cloud "sudo rm -rf $APP/src && sudo mkdir $APP/src && sudo tar xzf - -C $APP/src"

ssh pswaqtch-cloud "cd $APP && sudo docker compose build --pull && sudo docker compose up -d && sudo docker image prune -f >/dev/null"

echo -n "Waiting for health"
for _ in $(seq 1 30); do
  if ssh pswaqtch-cloud "curl -fsS -o /dev/null http://127.0.0.1:3100/api/health"; then echo " OK"; exit 0; fi
  echo -n "."; sleep 2
done
echo " FAILED"; ssh pswaqtch-cloud "cd $APP && sudo docker compose logs --tail 50 web"; exit 1
