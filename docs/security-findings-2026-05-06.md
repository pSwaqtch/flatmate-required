# Security Findings - 2026-05-06

Scope: focused review of API routes, auth helpers, admin moderation, account deletion, database access, environment handling, and production dependency audit. Updated after commits `4c58a23`, `da884ac`, and the follow-up admin-delete Firebase configuration guard.

## Summary

| Severity | Area | Status |
| --- | --- | --- |
| High | Unauthenticated admin coordinate backfill | Fixed |
| High | Admin/user deletion audit gap | Fixed |
| High | Admin delete could orphan Firebase account if Firebase Admin was not configured | Fixed |
| High | Destructive seed endpoint guarded only by `NODE_ENV` | Fixed |
| Medium | Phone-to-email account enumeration | Fixed by disabling phone resolution by default |
| Medium | Rate limiting fails open when Redis is unavailable | Fixed with in-memory fallback |
| Medium | Production Postgres TLS disables certificate verification | Fixed in code; Vercel must provide CA or explicit temporary override |
| Low/Medium | Production dependency audit findings | Partially fixed |
| Low | Deletion audit stores retained PII | Accepted with admin-only access; needs retention policy |

## Fixed Findings

### High - Unauthenticated Admin Coordinate Backfill

File: `src/app/api/admin/backfill-coords/route.ts`

Previous state: `POST /api/admin/backfill-coords` performed database updates without authentication or authorization.

Current state:
- The route now calls `requireAdminFromRequest`.
- Requests require a valid Firebase bearer token.
- The token must resolve to an unbanned database user with `is_admin = true`.

Residual risk:
- The endpoint is still deployed and can perform bulk DB updates when called by an admin.
- Keep it admin-only, monitor use, or remove it after coordinate backfills are no longer needed.

### High - Account Deletion Was Not Audited

Files:
- `schema.sql`
- `src/services/user.service.ts`
- `src/app/api/profile/account/route.ts`
- `src/app/admin/page.tsx`
- `src/app/api/admin/users/[id]/route.ts`

Previous state: deleting a user removed the Firebase Auth user and then deleted the Postgres `users` row. Related listings, flatmate profile, and bookmarks were removed by cascade. Admins had no durable deletion history after the row was gone.

Current state:
- Added `account_deletion_audit`.
- Self-service deletion records an audit row before the database user row is deleted.
- Admin deletion records `deletion_type = 'admin'` plus the deleting admin identifiers.
- The audit retains identity basics and content counts only: user id, Firebase UID, email, name, phone, listing counts, flatmate profile presence/visibility, deletion type, actor, timestamp.
- The admin dashboard shows recent deleted accounts.
- The live Oracle table was created and ownership assigned to the app DB user.

Residual risk:
- Audit data intentionally retains email/phone after account deletion. This is useful for abuse/support history but needs a retention policy.
- Recommended retention: keep for a defined window such as 90-180 days unless legal/support requirements say otherwise.

### High - Admin Delete Could Leave Firebase Account Alive

File: `src/app/api/admin/users/[id]/route.ts`

Previous state in the first admin-delete implementation: if `firebaseAdminAuth` was unavailable, admin deletion could remove the database user while leaving the Firebase Auth user intact.

Current state:
- If the target user has `firebase_uid` and Firebase Admin is not configured, admin delete returns an error and does not delete the database row.
- If the Firebase user is already missing, `auth/user-not-found` is tolerated so stale DB rows can still be cleaned up.

Residual risk:
- Firebase deletion and Postgres deletion are not a distributed transaction. A failure after Firebase deletion but before DB commit can leave a stale DB row. This is preferable to leaving an active Firebase account after DB deletion, but it should be monitored.

## Open Findings

### Low/Medium - Remaining Production Dependency Audit Findings

Command run:

```bash
npm audit --omit=dev
```

Current result after moving `shadcn` to `devDependencies`: 10 vulnerabilities, 8 low and 2 moderate.

Remaining notable chains:
- `next@16.2.4` includes `postcss@8.4.31`, affected by a moderate PostCSS advisory. The audit force fix would install `next@9.3.3`, which is not acceptable for this app.
- `firebase-admin@13.8.0` pulls `@tootallnate/once@2.0.0` through Google Cloud Storage dependencies. The audit force fix would install `firebase-admin@10.3.0`, a breaking downgrade.

Recommendation:
- Track Next.js and Firebase Admin patch releases for non-breaking fixes.
- Do not run `npm audit fix --force` blindly; it suggests breaking downgrades.

## Newly Fixed Findings

### High - Destructive Seed Endpoint Depends Only On NODE_ENV

File: `src/app/api/seed/route.ts`

Previous state: `POST /api/seed` truncated `users`, `listings`, `bookmarks`, and `flatmate_profiles`. It was blocked only when `process.env.NODE_ENV === "production"`.

Current state:
- The route requires `ALLOW_SEED_ROUTE === "true"`.
- The route requires `X-Seed-Token` to match `SEED_ROUTE_TOKEN`.
- Failed authorization returns 404.
- Internal error details and stacks are no longer returned to clients.

Operational note:
- Do not set `ALLOW_SEED_ROUTE=true` in Vercel production.

### Medium - Phone Login Endpoint Enables Account Enumeration

File: `src/app/api/auth/resolve-phone-login/route.ts`

Previous state: `POST /api/auth/resolve-phone-login` returned an email address when a verified phone number matched exactly one user.

Current state:
- The frontend login flow now requires email, not phone.
- The phone resolution endpoint is disabled unless `ALLOW_PHONE_LOGIN_RESOLVE === "true"`.
- Non-matches return a generic message.

Residual risk:
- If `ALLOW_PHONE_LOGIN_RESOLVE=true` is enabled later, returning email by phone reintroduces enumeration risk. Prefer a Firebase-first phone auth flow instead.

### Medium - Rate Limiting Fails Open

File: `src/services/security.service.ts`

Previous state: `SecurityService.checkRateLimit` returned `true` when Redis was missing, unavailable, or errored.

Current state:
- Redis remains the primary limiter.
- If Redis fails, an in-memory per-process fallback enforces the same limit/window for that app instance.

Residual risk:
- The in-memory fallback is per serverless/runtime instance and resets on cold starts. It is a safety fallback, not a full replacement for Redis.
- Keep `REDIS_URL` configured in production.

### Medium - Postgres TLS Certificate Verification Disabled

File: `src/lib/db.ts`

Previous state: production DB connections used TLS with `rejectUnauthorized: false`.

Current state:
- Production defaults to certificate verification.
- `DATABASE_CA_CERT` can provide a PEM CA certificate with escaped newlines.
- `DATABASE_SSL=disable` can disable SSL for local/private tunnel deployments.
- `DATABASE_SSL_REJECT_UNAUTHORIZED=false` remains available only as an explicit temporary compatibility override.

## Additional Operational Notes

- Vercel `DATABASE_URL` must use the Oracle Postgres host/IP reachable from Vercel, not the Docker Compose service name `postgres`.
- Local `.env` and `.env.local` contain the database password and should remain ignored by Git.
- The live Oracle database currently has `account_deletion_audit` created and owned by `flatmate`.
- `krupalvirani@gmail.com` is an allowed admin email exception in code and schema.
- Focused ESLint and `npx tsc --noEmit` passed for the admin/delete/audit changes.
- Full repo lint has existing unrelated failures in older files.
