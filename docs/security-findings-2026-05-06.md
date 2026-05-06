# Security Findings - 2026-05-06

Scope: focused review of API routes, auth helpers, admin moderation, account deletion, database access, environment handling, and production dependency audit. Updated after commits `4c58a23`, `da884ac`, and the follow-up admin-delete Firebase configuration guard.

## Summary

| Severity | Area | Status |
| --- | --- | --- |
| High | Unauthenticated admin coordinate backfill | Fixed |
| High | Admin/user deletion audit gap | Fixed |
| High | Admin delete could orphan Firebase account if Firebase Admin was not configured | Fixed |
| High | Destructive seed endpoint guarded only by `NODE_ENV` | Open |
| Medium | Phone-to-email account enumeration | Open |
| Medium | Rate limiting fails open when Redis is unavailable | Open |
| Medium | Production Postgres TLS disables certificate verification | Open |
| Low/Medium | Production dependency audit findings | Open |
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

### High - Destructive Seed Endpoint Depends Only On NODE_ENV

File: `src/app/api/seed/route.ts`

`POST /api/seed` truncates `users`, `listings`, `bookmarks`, and `flatmate_profiles`. It is blocked only when `process.env.NODE_ENV === "production"`.

Impact:
- A misconfigured deployment, preview deployment, or non-production environment with real data can be wiped by an unauthenticated request.

Recommendation:
- Require an explicit seed secret, for example `X-Seed-Token`.
- Keep destructive seed functionality out of deployed app routes where possible.
- Add a second hard guard such as `ALLOW_SEED_ROUTE === "true"`.

### Medium - Phone Login Endpoint Enables Account Enumeration

File: `src/app/api/auth/resolve-phone-login/route.ts`

`POST /api/auth/resolve-phone-login` returns an email address when a verified phone number matches exactly one user.

Impact:
- Attackers can map phone numbers to student email addresses.
- This increases privacy risk and supports targeted phishing or credential attacks.

Recommendation:
- Avoid returning the email directly. Consider sending a login hint out-of-band or requiring Firebase phone verification before exposing account linkage.
- If the product requires this behavior, keep strict rate limiting, generic responses, and monitoring.

### Medium - Rate Limiting Fails Open

File: `src/services/security.service.ts`

`SecurityService.checkRateLimit` returns `true` when Redis is missing, unavailable, or errors.

Impact:
- Brute-force and enumeration protections silently turn off if `REDIS_URL` is not configured or Redis is unhealthy.
- This directly affects sensitive endpoints such as phone login resolution and profile/listing mutation limits.

Recommendation:
- For sensitive auth/account endpoints, fail closed or use a conservative in-memory fallback.
- Add health/alerting for disabled Redis.
- Ensure `REDIS_URL` is set for production if rate limiting is required.

### Medium - Postgres TLS Certificate Verification Disabled

File: `src/lib/db.ts`

Production DB connections use:

```ts
ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false
```

Impact:
- TLS may encrypt traffic, but the server certificate is not verified.
- This weakens protection when Vercel connects to Postgres over a public network.

Recommendation:
- Use a validated CA certificate or managed database connection settings.
- Only use `rejectUnauthorized: false` as a temporary workaround.
- If using a VM-hosted Postgres instance, prefer a private tunnel, pooler with TLS, or strict firewall rules plus certificate validation.

### Low/Medium - Dependency Audit Findings

Command previously run:

```bash
npm audit --omit=dev
```

Result at the time: 14 vulnerabilities, 8 low and 6 moderate.

Notable chains:
- `next@16.2.4` includes `postcss@8.4.31`, affected by a moderate PostCSS advisory.
- `firebase-admin@13.8.0` pulls `@tootallnate/once@2.0.0` through Google Cloud Storage dependencies.
- `shadcn@4.6.0` pulls `@modelcontextprotocol/sdk`, `express-rate-limit`, and `ip-address@10.1.0`.

Recommendation:
- Check for compatible updates before using `npm audit fix --force`, because the suggested force fixes include breaking changes or downgrades.
- Move `shadcn` from `dependencies` to `devDependencies` if it is used only as a CLI/tooling package.
- Track Next.js and Firebase Admin patch releases for non-breaking fixes.

## Additional Operational Notes

- Vercel `DATABASE_URL` must use the Oracle Postgres host/IP reachable from Vercel, not the Docker Compose service name `postgres`.
- Local `.env` and `.env.local` contain the database password and should remain ignored by Git.
- The live Oracle database currently has `account_deletion_audit` created and owned by `flatmate`.
- `krupalvirani@gmail.com` is an allowed admin email exception in code and schema.
- Focused ESLint and `npx tsc --noEmit` passed for the admin/delete/audit changes.
- Full repo lint has existing unrelated failures in older files.
