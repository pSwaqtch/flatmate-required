# FlatMate media server

Tiny VM-side companion service for uploaded media.

## What it does

- Accepts authenticated uploads at `POST /api/upload`
- Stores files on disk
- Serves uploaded files back from `GET /uploads/<file>`

## Environment

See [`.env.example`](./.env.example).

## Suggested deployment

1. Run the service on the VM with Node 20:
   `npm start`
2. Put Caddy in front of it:
   - proxy `media.flatmate-required.com` to `127.0.0.1:4100`
3. Point the app to it with:
   - `MEDIA_UPLOAD_URL=https://media.flatmate-required.com/api/upload`
   - `NEXT_PUBLIC_MEDIA_BASE_URL=https://media.flatmate-required.com`

## Storage

- Default disk path: `/var/www/uploads`
- Keep that directory on the VM’s persistent volume
- Back it up separately from Postgres

## Notes

- The upload token must match the app’s `MEDIA_UPLOAD_TOKEN`
- Files are validated as PNG, JPEG, or WebP
- Maximum upload size is 5 MB per image
