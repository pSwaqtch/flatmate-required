# Deployment Guide

## Current setup (since 2026-12-04): everything on the Oracle VM

The app no longer runs on Vercel. `www.flatmate-required.com` is served by the `pswaqtch-cloud` VM:

```
Caddy (TLS) → flatmate-web container 127.0.0.1:3100 (Next.js standalone, this repo's Dockerfile)
                ├─ Postgres 127.0.0.1:5432 (role flatmate_web, localhost only; not reachable from the internet)
                ├─ Redis 127.0.0.1:6379
                └─ media server 127.0.0.1:4100 (media.flatmate-required.com)
```

- Deploy from the Mac: `./scripts/deploy-oracle.sh` (needs `ssh pswaqtch-cloud` over Tailscale). It ships the tracked files of this
  checkout, including uncommitted edits, builds the image on the server and waits for `/api/health`. Pushing to GitHub does **not** deploy.
- Server files: `/srv/apps/flatmate-web/docker-compose.yml` and `.env` (all env vars, root only). `NEXT_PUBLIC_*` values are build-time:
  change them in that `.env`, then redeploy.
- A new `NEXT_PUBLIC_*` variable must also be added as an `ARG`/`ENV` pair in the `Dockerfile` and as a build arg in the server's compose file.
- Server runbook (Caddy, firewall, DNS, rollback to Vercel): `oracle/pSwaqtch-cloud/README.md`, section "FlatMate Required".

The rest of this file is the older split setup (app on Vercel, Postgres and media on the VM), kept for reference.

---

# Old: Split Architecture

```
Vercel                          Oracle VM
──────────────────────          ──────────────────────────────────────
Next.js (SSR + API routes)  →   Caddy (TLS termination)
                                  ↓
                                media-server :4100 (localhost only)
                                  ↓ stores to
                                /var/www/uploads

                            →   Postgres :5432 (localhost only)
```

---

## 1 — Oracle VM: initial setup

```bash
# Install Node 20, Caddy, Postgres 16
sudo apt update && sudo apt install -y caddy postgresql-16

# Firewall: only 22, 80, 443 public. Everything else blocked.
sudo iptables -A INPUT -p tcp --dport 4100 -j DROP   # media server stays internal
sudo iptables -A INPUT -p tcp --dport 5432 -j DROP   # postgres stays internal
```

---

## 2 — Oracle VM: Postgres

```bash
sudo -u postgres psql -c "CREATE USER flatmate WITH PASSWORD 'STRONG_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE flatmate OWNER flatmate;"
sudo -u postgres psql -d flatmate -f /path/to/schema.sql
```

In `/etc/postgresql/16/main/pg_hba.conf`, ensure only local connections:

```
host  flatmate  flatmate  127.0.0.1/32  scram-sha-256
```

---

## 3 — Oracle VM: media server

```bash
git clone <repo> /opt/flatemate
cd /opt/flatemate/media-server

cp .env.example .env
# Edit .env:
#   MEDIA_HOST=127.0.0.1
#   MEDIA_UPLOAD_TOKEN=<same random secret as Vercel>
#   MEDIA_STORAGE_DIR=/var/www/uploads

sudo mkdir -p /var/www/uploads && sudo chown $USER:$USER /var/www/uploads

# Run as a systemd service
sudo tee /etc/systemd/system/flatemate-media.service <<EOF
[Unit]
Description=FlatMate media server
After=network.target

[Service]
User=$USER
WorkingDirectory=/opt/flatemate/media-server
EnvironmentFile=/opt/flatemate/media-server/.env
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now flatemate-media
```

---

## 4 — Oracle VM: Caddy for media subdomain

Add a second block to `/etc/caddy/Caddyfile`:

```caddy
media.flatmate-required.com {
    # Allow Vercel API → media server uploads. Auth is enforced by X-Upload-Token.
    handle /api/upload {
        reverse_proxy 127.0.0.1:4100
    }

    # Serve uploaded images publicly
    handle /uploads/* {
        reverse_proxy 127.0.0.1:4100
    }

    # Block everything else
    respond 404
}
```

Set `MEDIA_UPLOAD_URL` on Vercel to the HTTPS URL (not the raw VM IP):

```bash
MEDIA_UPLOAD_URL=https://media.flatmate-required.com/api/upload
```

Test the endpoint responds (401 = reachable, token auth working):

```bash
curl -i https://media.flatmate-required.com/api/upload -X POST
# Expected: HTTP 401 Unauthorized
```

---

## 5 — Vercel: environment variables

Set these in **Vercel → Project → Settings → Environment Variables**:

```bash
# Database
DATABASE_URL=postgres://flatmate:STRONG_PASSWORD@<oracle-vm-ip>:5432/flatmate
# Recommended when Postgres TLS uses a private/self-signed CA:
DATABASE_CA_CERT=<postgres-ca-pem-with-newlines-escaped>
# Temporary compatibility only if certificate validation is not ready:
# DATABASE_SSL_REJECT_UNAUTHORIZED=false

# Auth
JWT_SECRET=<64-char random hex>        # openssl rand -hex 32

# Media — upload goes direct to VM; public reads go through Caddy/HTTPS
NEXT_PUBLIC_MEDIA_BASE_URL=https://media.flatmate-required.com
MEDIA_UPLOAD_URL=https://media.flatmate-required.com/api/upload
MEDIA_UPLOAD_TOKEN=<same token as media-server .env>

# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=

# Google Maps
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=

# Free self-hosted analytics on Oracle VM
# Use either NEXT_PUBLIC_UMAMI_URL or NEXT_PUBLIC_UMAMI_SCRIPT_URL.
NEXT_PUBLIC_UMAMI_URL=https://analytics.flatmate-required.com
NEXT_PUBLIC_UMAMI_WEBSITE_ID=86be073d-0780-41f5-b281-ef41ef5f20b6

# Destructive/dev-only routes remain disabled unless explicitly enabled.
ALLOW_SEED_ROUTE=false
ALLOW_PHONE_LOGIN_RESOLVE=false
```

> **Database over the internet**: Vercel → Oracle requires one of:
> - (a) Tailscale tunnel between Vercel and the VM *(most secure)*
> - (b) A connection pooler (PgBouncer) with TLS
> - (c) Postgres open to Vercel's egress IPs only, with `sslmode=require` in `DATABASE_URL`
>
> Option (c) is the simplest to start with. Vercel publishes their egress IP ranges; add only those to Oracle's Security List on port 5432.

---

## 6 — DNS

| Hostname | Record | Value |
|----------|--------|-------|
| `flatmate-required.com` | CNAME / A | Vercel (per their dashboard) |
| `media.flatmate-required.com` | A | Oracle VM public IP |
| `analytics.flatmate-required.com` | A | Oracle VM public IP |

---

## 7 — Security vulnerabilities fixed before deploy

| # | Severity | What was fixed |
|---|----------|----------------|
| 1 | CRITICAL | Rate-limit IP spoofing — now uses rightmost `X-Forwarded-For` hop |
| 2 | CRITICAL | Rate-limit key included pathname — per-listing-ID bypass closed |
| 3 | HIGH | Upload magic-byte validation — rejects polyglot files |
| 4 | HIGH | PATCH `/listings/[id]` body now Zod-validated |
| 5 | HIGH | Media server defaults to `127.0.0.1` — not publicly reachable |
| 6 | MEDIUM | Media server refuses to start if `MEDIA_UPLOAD_TOKEN` is unset |
| 7 | MEDIUM | Upload route validates media server returns a `/uploads/` path (open redirect) |
| 8 | MEDIUM | Internal error details stripped from all API 500 responses |
| 9 | LOW | `JWT_SECRET` required unconditionally — no dev fallback in production |

---

## 8 — Go-live checklist

- [ ] `JWT_SECRET` set on Vercel (different value from dev)
- [ ] `MEDIA_UPLOAD_TOKEN` identical on both sides, never committed to git
- [ ] Oracle Security List: only ports 22, 80, 443 open publicly
- [ ] Postgres `pg_hba.conf` restricts to known IPs; `sslmode=require` in `DATABASE_URL`
- [ ] Media server confirmed on localhost only: `ss -tlnp | grep 4100` shows `127.0.0.1`
- [ ] `/var/www/uploads` on a persistent block volume, not ephemeral disk
- [ ] Caddy blocks public upload endpoint: `curl https://media.flatmate-required.com/api/upload` → 404
- [ ] `systemctl status flatemate-media` → active (running)
- [ ] First test upload works end-to-end after deploy

---

## 9 — Oracle Linux 9 specifics (what differs from the guide above)

The guide above was written for Ubuntu/Debian. These notes record what was actually done on the Oracle Linux 9.7 (aarch64) VM.

### Package manager

Use `dnf`, not `apt`. EPEL is available as `oracle-epel-release-el9`.

### Caddy

Installed from EPEL (v2.6.4). The default Caddyfile at `/etc/caddy/Caddyfile` ships with an `http://` placeholder block that must be replaced entirely.

```bash
sudo dnf install -y epel-release
sudo dnf install -y caddy
sudo systemctl enable --now caddy
```

Nginx was pre-installed on the VM and held port 80. It was stopped and disabled:

```bash
sudo systemctl stop nginx && sudo systemctl disable nginx
```

### PostgreSQL 16

```bash
sudo dnf install -y https://download.postgresql.org/pub/repos/yum/reporpms/EL-9-aarch64/pgdg-redhat-repo-latest.noarch.rpm
sudo dnf -qy module disable postgresql
sudo dnf install -y postgresql16-server postgresql16 postgresql16-contrib
sudo /usr/pgsql-16/bin/postgresql-16-setup initdb
sudo systemctl enable --now postgresql-16
```

`postgresql16-contrib` is required for the `pgcrypto` and `uuid-ossp` extensions used by the schema. The `psql` binary is at `/usr/pgsql-16/bin/psql`.

The schema file at `/home/opc/flatemate-required/schema.sql` must be copied to a world-readable path before running as the `postgres` user:

```bash
sudo cp /home/opc/flatemate-required/schema.sql /tmp/schema.sql
sudo -u postgres /usr/pgsql-16/bin/psql -d flatmate -f /tmp/schema.sql
```

pg_hba.conf is at `/var/lib/pgsql/16/data/pg_hba.conf`.

### Firewall

Oracle Linux uses `firewalld`. `http` and `https` services were already allowed. Port 4100 and 5432 are not opened — they remain internal.

```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

> **Oracle Cloud Security List** — firewalld alone is not sufficient. Ports 4100 and 5432 must also be absent from the VCN Security List in the Oracle Cloud Console (Networking → VCN → Security Lists). Only 22, 80, 443 should be open inbound.

### Repo location

The project was copied to `/opt/flatemate` (not git-cloned):

```bash
sudo cp -r /home/opc/flatemate-required /opt/flatemate
sudo chown -R opc:opc /opt/flatemate
```

### Credentials

Secrets are stored only in `/opt/flatemate/media-server/.env` (on the VM) and in Vercel environment variables. Never commit them to git.

### What still needs doing

1. ~~**Domain** — set `/etc/caddy/Caddyfile` to `media.flatmate-required.com`~~ ✅ done
2. ~~**DNS** — add A records for `media.flatmate-required.com` and `analytics.flatmate-required.com` → `140.238.224.189`~~ ✅ added
3. **Oracle Security List** — confirm only 22, 80, 443 are open inbound in the cloud console.
4. **Vercel env vars** — set `DATABASE_URL`, `MEDIA_UPLOAD_URL`, `MEDIA_UPLOAD_TOKEN`, `NEXT_PUBLIC_MEDIA_BASE_URL`, `JWT_SECRET`, all Firebase/Maps keys, and the Umami analytics keys (see §5).
5. **Persistent storage** — confirm `/var/www/uploads` is on a block volume, not the boot disk.
