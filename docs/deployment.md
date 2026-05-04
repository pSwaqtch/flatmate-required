# Deployment Guide — Split Architecture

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
media.yourdomain.com {
    # Only proxy /uploads/* reads publicly.
    # Upload writes go directly from Vercel → VM:4100 (never through Caddy).
    handle /uploads/* {
        reverse_proxy 127.0.0.1:4100
    }

    # Block everything else — /api/upload must not be publicly reachable.
    respond 404
}
```

Test that the upload endpoint is blocked after deploy:

```bash
curl -i https://media.yourdomain.com/api/upload
# Expected: HTTP 404
```

---

## 5 — Vercel: environment variables

Set these in **Vercel → Project → Settings → Environment Variables**:

```bash
# Database
DATABASE_URL=postgres://flatmate:STRONG_PASSWORD@<oracle-vm-ip>:5432/flatmate

# Auth
JWT_SECRET=<64-char random hex>        # openssl rand -hex 32

# Media — upload goes direct to VM; public reads go through Caddy/HTTPS
NEXT_PUBLIC_MEDIA_BASE_URL=https://media.yourdomain.com
MEDIA_UPLOAD_URL=http://<oracle-vm-ip>:4100/api/upload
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
| `yourdomain.com` | CNAME / A | Vercel (per their dashboard) |
| `media.yourdomain.com` | A | Oracle VM public IP |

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
- [ ] Caddy blocks public upload endpoint: `curl https://media.yourdomain.com/api/upload` → 404
- [ ] `systemctl status flatemate-media` → active (running)
- [ ] First test upload works end-to-end after deploy
