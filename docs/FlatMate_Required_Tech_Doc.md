# FlatMate Required — Technical Documentation

End-to-end technical spec: architecture, data models, auth flows, APIs, deployment.

---

## 1. Tech Stack (Final Recommendation)

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js 14+ (App Router) + TypeScript + Tailwind CSS** | SSR for SEO, fast dev, mobile-friendly |
| UI Components | **shadcn/ui** | Copy-paste, customizable, no vendor lock-in |
| Backend | **Next.js API Routes / Server Actions** | One codebase, no separate server |
| Database | **PostgreSQL** (self-hosted on Oracle VM) | Free forever on OCI free tier |
| Auth | **Firebase Authentication** (email link or password + phone OTP) | Firebase owns sign-in; backend only verifies Firebase ID tokens |
| File Storage | **Oracle Object Storage** (10 GB free) or **Cloudinary** free tier | Listing photos, profile pics |
| Hosting | **Oracle Cloud Infrastructure (OCI) Always Free** | 4 ARM cores + 24 GB RAM free *forever* |
| Reverse Proxy | **Caddy** or **Nginx** | Auto-SSL via Let's Encrypt |
| Payments (donations) | **Razorpay** | India-first, UPI support |
| Monitoring | **Sentry** (free tier) + **Uptime Kuma** (self-hosted) | Error tracking + uptime |
| Maps (optional) | **Leaflet + OpenStreetMap** | Free, no API key needed |

**Estimated monthly cost (up to ~5K active users):** ₹0. Truly free — Oracle's free tier is permanent, and Firebase phone verification keeps OTP handling off your servers. Your only paid line item kicks in after you exceed the relevant usage limits.

---

## 2. System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     User Browser / Mobile                     │
└──────────────────────────────┬───────────────────────────────┘
                               │ HTTPS (Let's Encrypt SSL)
                ┌──────────────▼──────────────┐
                │  Caddy Reverse Proxy        │
                │  (Oracle Cloud VM)          │
                └──────────────┬──────────────┘
                               │
                ┌──────────────▼──────────────┐
                │      Next.js App            │
                │      (Node, PM2)            │
                │      Port 3000              │
                └──────────────┬──────────────┘
                               │
                ┌──────────────▼──────────────┐
                │      PostgreSQL             │
                │      (local on VM)          │
                │      Port 5432              │
                └──────────────────────────────┘
   │     All running on the same OCI Always Free VM
   │
   │ External calls:
   ├──────────────► Firebase Authentication (email + phone)
   ├──────────────► Razorpay (Donations + webhooks back)
   └──────────────► Oracle Object Storage (Photos, optional)
```

---

## 3. Database Schema (PostgreSQL)

### 3.1 `users` table

Since we're self-hosting Postgres, we manage application users ourselves. Firebase Authentication owns identity and sign-in state; we store a `users` row keyed to the Firebase user.

```sql
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

create table public.users (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text unique,
  full_name text not null,
  email text not null unique,
  email_verified timestamptz, -- set after verifying a Firebase ID token
  phone text,
  phone_verified boolean default false,
  gender text check (gender in ('male', 'female', 'other')) not null,
  year_of_study int,
  branch text,
  bio text,
  avatar_url text,
  is_banned boolean default false,
  is_admin boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Only Nirma emails allowed
alter table public.users
  add constraint nirma_email_only
  check (email like '%@nirmauni.ac.in');

create index idx_users_email on users(email);
create index idx_users_firebase_uid on users(firebase_uid) where firebase_uid is not null;
create index idx_users_phone on users(phone) where phone is not null;
```

### 3.2 `listings`

```sql
create type listing_type as enum ('has_flat', 'looking_for_flat', 'broker_lead');
create type room_type as enum ('private', 'shared');
create type furnishing_type as enum ('furnished', 'semi_furnished', 'unfurnished');
create type gender_pref as enum ('male', 'female', 'any');

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type listing_type not null,
  
  -- Common fields
  title text not null,
  description text,
  location_area text not null,
  location_landmark text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  distance_from_campus_km numeric(4,2),
  gender_preference gender_pref default 'any',
  move_in_date date,
  
  -- Has-flat specific
  flat_name text,
  total_rent numeric(10,2),
  current_occupants int,
  rent_share_per_person numeric(10,2),
  room_type room_type,
  has_ac boolean,
  furnishing furnishing_type,
  facilities jsonb default '[]'::jsonb, -- ["wifi", "washing_machine", ...]
  deposit numeric(10,2),
  bills_included boolean,
  veg_only boolean,
  smoking_allowed boolean,
  
  -- Looking-for-flat specific
  budget_min numeric(10,2),
  budget_max numeric(10,2),
  preferred_areas text[],
  group_size int, -- how many people in their group
  
  -- Broker-lead specific
  broker_name text,
  broker_phone text,
  
  -- Meta
  photos text[] default array[]::text[], -- public URLs served by Caddy from /uploads
  is_active boolean default true,
  views_count int default 0,
  expires_at timestamptz default (now() + interval '30 days'),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_listings_active on listings(is_active, created_at desc);
create index idx_listings_type on listings(type) where is_active = true;
create index idx_listings_location on listings(location_area) where is_active = true;
```

### 3.3 `bookmarks`, `reports`, `donations`

```sql
create table public.bookmarks (
  user_id uuid references users(id) on delete cascade,
  listing_id uuid references listings(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, listing_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references users(id),
  reported_user_id uuid references users(id),
  reported_listing_id uuid references listings(id),
  reason text not null,
  status text default 'pending', -- pending, resolved, dismissed
  created_at timestamptz default now()
);

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  amount numeric(10,2) not null,
  razorpay_payment_id text,
  status text default 'pending',
  created_at timestamptz default now()
);
```

---

## 4. Authorization Strategy (API-Layer)

Because we self-host Postgres on Oracle Cloud, the database is **not exposed to the browser**. All queries flow through the Next.js backend, which means access control happens in the API layer rather than via Postgres RLS. This is simpler, faster, and gives you full control.

### 4.1 The Rule

Every API route falls into one of three buckets:

| Bucket | Auth required | Example |
|---|---|---|
| **Public** | None | `GET /api/listings` (browse), `GET /api/listings/:id` (with phone redacted) |
| **Authenticated** | Valid Firebase ID token | Create listing, send message, bookmark |
| **Owner-only** | Valid Firebase ID token + `user.id === resource.user_id` | Edit/delete own listing |
| **Admin** | Valid Firebase ID token + `user.is_admin === true` | Ban users, remove listings |

### 4.2 Auth Middleware

```typescript
// lib/auth.ts
import { firebaseAdminAuth } from '@/lib/firebase-admin';
import { db } from '@/lib/db';

export async function requireAuth(req: Request) {
  const bearer = req.headers.get('authorization');
  const idToken = bearer?.startsWith('Bearer ') ? bearer.slice(7) : null;
  if (!idToken) {
    throw new Response('Unauthorized', { status: 401 });
  }

  const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
  if (!decoded.email || !decoded.email.endsWith('@nirmauni.ac.in')) {
    throw new Response('Forbidden', { status: 403 });
  }

  const { rows } = await db.query(
    'select * from users where firebase_uid = $1',
    [decoded.uid]
  );
  if (rows.length === 0) {
    throw new Response('Unauthorized', { status: 401 });
  }
  return rows[0];
}

export async function requireOwner(req: Request, resourceUserId: string) {
  const user = await requireAuth(req);
  if (user.id !== resourceUserId && !user.isAdmin) {
    throw new Response('Forbidden', { status: 403 });
  }
  return user;
}

export async function requireAdmin(req: Request) {
  const user = await requireAuth(req);
  if (!user.isAdmin) {
    throw new Response('Forbidden', { status: 403 });
  }
  return user;
}
```

### 4.3 Usage in routes

```typescript
// app/api/listings/[id]/route.ts
export async function PATCH(req: Request, { params }) {
  const listing = await db.query('SELECT user_id FROM listings WHERE id = $1', [params.id]);
  await requireOwner(listing.user_id); // throws if not owner
  
  const body = await req.json();
  await db.query('UPDATE listings SET ... WHERE id = $1', [params.id]);
  return Response.json({ ok: true });
}
```

### 4.4 Defence-in-depth: Optional Postgres-level safeguards

Even though the DB isn't internet-exposed, add these as belt-and-braces:

```sql
-- Create a limited-privilege app role; the Next.js app connects as this user
create role flatmate_app login password 'strong-random-password';
grant connect on database flatmate to flatmate_app;
grant usage on schema public to flatmate_app;
grant select, insert, update, delete on all tables in schema public to flatmate_app;
grant usage on all sequences in schema public to flatmate_app;

-- Read-only role for backups / analytics
create role flatmate_readonly login password 'another-strong-password';
grant connect on database flatmate to flatmate_readonly;
grant usage on schema public to flatmate_readonly;
grant select on all tables in schema public to flatmate_readonly;
```

Never connect as the `postgres` superuser from the app — use `flatmate_app`.

### 4.5 Hiding Contact Info — Reminder

The "logged-out users see no phone numbers" rule is enforced in the API response shaping (Section 7), never trust the frontend to hide it.

---

## 5. Authentication Flow (Detailed)

We use **Firebase Authentication** for both email and phone sign-in. The frontend handles the Firebase UI for email link or password login plus phone verification; the backend only verifies Firebase ID tokens and then marks `users.email_verified = true` and/or `users.phone_verified = true`.

### 5.1 Signup — Step-by-step

```
1. User enters Nirma email + phone number + basic profile (name, gender, year)
2. Frontend validates email regex: /@nirmauni\.ac\.in$/
   Frontend validates phone: 10 digits, Indian format
3. Frontend completes Firebase email auth flow (email link or password)
   → Frontend then starts Firebase phone verification
   → Firebase sends OTP directly to the phone number
   → User completes the Firebase phone auth flow on the client
   → Frontend receives Firebase ID tokens for the signed-in user
4. Frontend POSTs Firebase ID token(s) to backend
   → Server verifies token with Firebase Admin SDK
   → Server confirms token.email ends with @nirmauni.ac.in
   → Server confirms token.phone_number matches the logged-in user's phone when present
   → Server upserts the user row keyed by firebase_uid
   → Server updates users.email_verified = now() and/or users.phone_verified = true
5. Both verified → redirect to /dashboard
```

### 5.2 Login — Returning user

```
1. User enters email
2. Firebase handles email link or password sign-in on the frontend
3. Frontend receives a Firebase ID token
4. Backend verifies the token and enforces `@nirmauni.ac.in`
   (Phone verification still runs through Firebase if `phone_verified=false`)
```

### 5.3 Firebase Email and Phone Verification — End-to-End Setup

#### One-time setup (Firebase)

1. Create a Firebase project and enable **Email** and **Phone** under Authentication
2. Register the web app and capture the public client config
3. Add the Firebase Admin SDK credentials to the backend environment
4. Use Firebase's email auth flow and web phone auth flow on the frontend with reCAPTCHA and authorized domains configured for `nirmauni.ac.in`

#### Frontend verification flow

```typescript
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';

const auth = getAuth();

// Email auth can use either email-link or password based sign-in, depending on product choice.
// The backend only cares about the resulting Firebase ID token.

const appVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {});
const phoneConfirmation = await signInWithPhoneNumber(auth, `+91${phone}`, appVerifier);
const phoneResult = await phoneConfirmation.confirm(otpFromUser);

const idToken = auth.currentUser
  ? await auth.currentUser.getIdToken()
  : await phoneResult.user.getIdToken();

await fetch('/api/auth/verify-firebase-token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  },
});
```

Firebase owns email verification, password handling if enabled, OTP delivery, resend logic, rate limiting, and reCAPTCHA hardening on the client. The backend does not store or issue auth tokens.

#### Verifying the Firebase token

```typescript
// app/api/auth/verify-firebase-token/route.ts
import { db } from '@/lib/db';
import { firebaseAdminAuth } from '@/lib/firebase-admin';

export async function POST(req: Request) {
  const bearer = req.headers.get('authorization');
  const body = await req.json().catch(() => ({}));
  const idToken = bearer?.startsWith('Bearer ') ? bearer.slice(7) : body.idToken;
  if (!idToken) return new Response('Unauthorized', { status: 401 });

  const decoded = await firebaseAdminAuth.verifyIdToken(idToken);

  if (!decoded.email || !decoded.email.endsWith('@nirmauni.ac.in')) {
    return Response.json({ error: 'Only Nirma University emails allowed' }, { status: 403 });
  }
  if (!decoded.email_verified) {
    return Response.json({ error: 'Email must be verified in Firebase' }, { status: 403 });
  }

  await db.query(
    `insert into users (firebase_uid, full_name, email, email_verified, phone, phone_verified)
     values ($1, $2, $3, case when $4 then now() else null end, $5, case when $6 then true else false end)
     on conflict (firebase_uid) do update set
       full_name = excluded.full_name,
       email = excluded.email,
       email_verified = case when excluded.email_verified is not null then excluded.email_verified else users.email_verified end,
       phone = coalesce(excluded.phone, users.phone),
       phone_verified = users.phone_verified or excluded.phone_verified
     returning id`,
    [
      decoded.uid,
      decoded.name ?? decoded.email?.split('@')[0] ?? 'User',
      decoded.email,
      Boolean(decoded.email_verified),
      decoded.phone_number ? decoded.phone_number.replace(/^\+91/, '') : null,
      Boolean(decoded.phone_number),
    ]
  );

  return Response.json({ success: true });
}
```

### 5.4 Why Firebase for authentication

- No custom auth tables or resend endpoints to maintain
- Email and phone sign-in both converge on the same Firebase token verification path
- The frontend still controls the user experience, but the server only trusts a signed Firebase token
- The server-side check is simple: token is valid, domain matches, then user fields are upserted

### 5.5 Frontend Auth UX

Firebase's web auth uses its own UI and reCAPTCHA for phone sign-in. Keep the auth pages as client-side flows, but treat them as Firebase screens rather than backend-backed login forms.
  maxLength={6}
  pattern="\d{6}"
/>
```

---

## 6. API Routes (Next.js App Router)

```
/api/auth/
  POST  verify-firebase-token → verify Firebase ID token, enforce domain, upsert user

/api/profile/
  GET   me                   → current user profile
  PATCH me                   → update profile
  POST  complete             → first-time profile completion

/api/listings/
  GET   /                    → list w/ filters (public)
  POST  /                    → create (auth required)
  GET   /:id                 → details (strips contact if no auth)
  PATCH /:id                 → update (owner only)
  DELETE /:id                → soft delete (owner only)
  POST  /:id/bookmark        → toggle bookmark

/api/donations/
  POST  /create-order        → creates Razorpay order
  POST  /webhook             → Razorpay payment webhook

/api/admin/
  GET   /reports             → admin only
  POST  /listings/:id/remove
  POST  /users/:id/ban
```

### Filtering example

```
GET /api/listings?type=has_flat&gender=female&budget_max=10000&ac=true&area=SG+Road
```

Server builds the query (using `pg` Node driver with parameterized queries):

```typescript
// app/api/listings/route.ts
import { db } from '@/lib/db';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const filters: string[] = ['l.is_active = true'];
  const params: any[] = [];
  
  if (searchParams.get('type')) {
    params.push(searchParams.get('type'));
    filters.push(`l.type = $${params.length}`);
  }
  if (searchParams.get('gender')) {
    params.push(searchParams.get('gender'));
    filters.push(`l.gender_preference IN ($${params.length}, 'any')`);
  }
  if (searchParams.get('budget_max')) {
    params.push(Number(searchParams.get('budget_max')));
    filters.push(`l.rent_share_per_person <= $${params.length}`);
  }
  if (searchParams.get('ac')) {
    params.push(searchParams.get('ac') === 'true');
    filters.push(`l.has_ac = $${params.length}`);
  }
  if (searchParams.get('area')) {
    params.push(`%${searchParams.get('area')}%`);
    filters.push(`l.location_area ILIKE $${params.length}`);
  }
  
  const sql = `
    SELECT l.*, u.full_name, u.avatar_url, u.gender
    FROM listings l
    JOIN users u ON u.id = l.user_id
    WHERE ${filters.join(' AND ')} AND u.is_banned = false
    ORDER BY l.created_at DESC
    LIMIT 20
  `;
  
  const { rows } = await db.query(sql, params);
  return Response.json(rows);
}
```

---

## 7. Hiding Contact Info for Logged-Out Users

In the listings detail API:

```typescript
// app/api/listings/[id]/route.ts
import { firebaseAdminAuth } from '@/lib/firebase-admin';
import { db } from '@/lib/db';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const bearer = req.headers.get('authorization');
  const idToken = bearer?.startsWith('Bearer ') ? bearer.slice(7) : null;
  const decoded = idToken ? await firebaseAdminAuth.verifyIdToken(idToken).catch(() => null) : null;
  const isAuthenticated = Boolean(decoded?.email && decoded.email.endsWith('@nirmauni.ac.in'));
  
  const { rows } = await db.query(
    `SELECT l.*,
            u.full_name, u.avatar_url, u.gender,
            CASE WHEN $2::bool THEN u.phone ELSE NULL END AS poster_phone,
            CASE WHEN $2::bool THEN l.broker_phone ELSE NULL END AS broker_phone_visible
     FROM listings l
     JOIN users u ON u.id = l.user_id
     WHERE l.id = $1 AND l.is_active = true`,
    [params.id, isAuthenticated]
  );
  
  if (rows.length === 0) {
    return new Response('Not found', { status: 404 });
  }
  
  // Increment view count async (don't block response)
  db.query('UPDATE listings SET views_count = views_count + 1 WHERE id = $1', [params.id])
    .catch(console.error);
  
  return Response.json(rows[0]);
}
```

The SQL itself decides what to return — phone fields come back `NULL` for unauthenticated users. This is safer than trusting JS code to delete the field after the fact.

---

## 8. File Upload (Listing Photos)

Two viable options on Oracle Cloud — pick one. **Oracle Object Storage** is the production-grade choice; **local disk on the VM** works for an MVP if you want to stay simple.

### 8.1 Option A: Oracle Object Storage (recommended)

Free tier includes 10 GB storage + 50K API requests/month. S3-compatible — you can use the AWS SDK.

#### One-time setup
1. OCI Console → Object Storage → Create Bucket: `flatmate-photos` (set visibility = public read)
2. Create a Customer Secret Key (Identity → Users → Your User → Customer Secret Keys)
3. Note your namespace, region, access key, secret key

#### Server-side signed upload

```typescript
// app/api/uploads/sign/route.ts
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { firebaseAdminAuth } from '@/lib/firebase-admin';
import { db } from '@/lib/db';

const s3 = new S3Client({
  region: process.env.OCI_REGION!,
  endpoint: `https://${process.env.OCI_NAMESPACE}.compat.objectstorage.${process.env.OCI_REGION}.oraclecloud.com`,
  credentials: {
    accessKeyId: process.env.OCI_ACCESS_KEY!,
    secretAccessKey: process.env.OCI_SECRET_KEY!,
  },
});

export async function POST(req: Request) {
  const bearer = req.headers.get('authorization');
  const idToken = bearer?.startsWith('Bearer ') ? bearer.slice(7) : null;
  if (!idToken) return new Response('Unauthorized', { status: 401 });

  const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
  if (!decoded.email || !decoded.email.endsWith('@nirmauni.ac.in')) {
    return Response.json({ error: 'Only Nirma University emails allowed' }, { status: 403 });
  }
  const { rows } = await db.query('select id from users where firebase_uid = $1', [decoded.uid]);
  if (rows.length === 0) return new Response('Unauthorized', { status: 401 });
  
  const { fileName, contentType } = await req.json();
  
  // Validate
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) {
    return Response.json({ error: 'Invalid file type' }, { status: 400 });
  }
  
  const key = `${rows[0].id}/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  
  const command = new PutObjectCommand({
    Bucket: 'flatmate-photos',
    Key: key,
    ContentType: contentType,
  });
  
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 }); // 5 min
  const publicUrl = `https://objectstorage.${process.env.OCI_REGION}.oraclecloud.com/n/${process.env.OCI_NAMESPACE}/b/flatmate-photos/o/${key}`;
  
  return Response.json({ uploadUrl, publicUrl });
}
```

#### Client-side upload

```typescript
import imageCompression from 'browser-image-compression';

async function uploadPhoto(file: File, listingId: string) {
  // Compress before upload
  const compressed = await imageCompression(file, {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
  });
  
  // Get signed URL from our API
  const { uploadUrl, publicUrl } = await fetch('/api/uploads/sign', {
    method: 'POST',
    body: JSON.stringify({ fileName: file.name, contentType: compressed.type }),
  }).then(r => r.json());
  
  // Upload directly to Oracle (bypasses our server, fast)
  await fetch(uploadUrl, {
    method: 'PUT',
    body: compressed,
    headers: { 'Content-Type': compressed.type },
  });
  
  // Save URL to listing
  await fetch(`/api/listings/${listingId}/photos`, {
    method: 'POST',
    body: JSON.stringify({ url: publicUrl }),
  });
}
```

### 8.2 Option B: Local disk on the VM (simpler MVP)

Save uploads under `/var/www/uploads/` and serve them via Caddy as static files.

```typescript
// app/api/uploads/route.ts
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { firebaseAdminAuth } from '@/lib/firebase-admin';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  const bearer = req.headers.get('authorization');
  const idToken = bearer?.startsWith('Bearer ') ? bearer.slice(7) : null;
  if (!idToken) return new Response('Unauthorized', { status: 401 });

  const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
  if (!decoded.email || !decoded.email.endsWith('@nirmauni.ac.in')) {
    return Response.json({ error: 'Only Nirma University emails allowed' }, { status: 403 });
  }
  const { rows } = await db.query('select id from users where firebase_uid = $1', [decoded.uid]);
  if (rows.length === 0) return new Response('Unauthorized', { status: 401 });
  
  const formData = await req.formData();
  const file = formData.get('file') as File;
  
  if (!file || file.size > 5 * 1024 * 1024) {
    return Response.json({ error: 'Invalid file' }, { status: 400 });
  }
  
  const userDir = path.join('/var/www/uploads', rows[0].id);
  await mkdir(userDir, { recursive: true });
  
  const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  const filepath = path.join(userDir, filename);
  await writeFile(filepath, Buffer.from(await file.arrayBuffer()));
  
  return Response.json({
    url: `${process.env.NEXT_PUBLIC_APP_URL}/uploads/${rows[0].id}/${filename}`,
  });
}
```

Caddy config for serving:
```
flatmaterequired.in {
  handle /uploads/* {
    root * /var/www
    file_server
  }
  handle {
    reverse_proxy localhost:3000
  }
}
```

**Trade-offs:** local disk = simpler but you lose images if the VM dies. Object Storage = redundant, CDN-style edge caching, but more setup. **Use local for MVP, migrate to Object Storage post-launch.**

### 8.3 Universal rules

- **Max 5MB**, image MIME types only — enforce on both client and server
- **Compress client-side** using `browser-image-compression` before upload
- **Sanitize filenames** — strip everything that isn't `[a-zA-Z0-9.-]`
- **Generate UUIDs** for filenames in production to prevent enumeration attacks
- **Limit to 5 photos per listing** to avoid abuse

---

## 9. Donation Flow (Razorpay)

```
1. User clicks "Donate ₹100"
2. POST /api/donations/create-order { amount: 100 }
   → Server calls Razorpay Orders API
   → Returns order_id
3. Frontend opens Razorpay Checkout modal with order_id
4. User pays via UPI/card
5. Razorpay → POST to /api/donations/webhook
   → Server verifies signature (HMAC-SHA256)
   → Updates donations table status=success
6. Frontend polls / listens for confirmation
```

```typescript
// app/api/donations/webhook/route.ts
import crypto from 'crypto';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('x-razorpay-signature');
  
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(body)
    .digest('hex');
  
  if (signature !== expected) {
    return new Response('Invalid signature', { status: 400 });
  }
  
  const event = JSON.parse(body);
  if (event.event === 'payment.captured') {
    await db.query(
      `UPDATE donations SET status = 'success', razorpay_payment_id = $1
       WHERE id = $2`,
      [
        event.payload.payment.entity.id,
        event.payload.payment.entity.notes.donation_id,
      ]
    );
  }
  
  return Response.json({ ok: true });
}
```

---

## 10. Background Jobs / Cron

We're on a Linux VM, so use **plain `cron`** — no third-party scheduler needed. Each job is just an HTTP call to a protected endpoint, fired by `crontab`.

### 10.1 Crontab on the VM

```bash
crontab -e
```

```
# Expire old listings — daily at 2 AM
0 2 * * * curl -s -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/expire-listings >> /var/log/flatmate-cron.log 2>&1

# Database backup — daily at 3 AM
0 3 * * * /home/ubuntu/flatmate/scripts/backup.sh >> /var/log/flatmate-backup.log 2>&1
```

Set `CRON_SECRET` in `/etc/environment` so it's available to crontab.

### 10.2 Endpoint implementation

```typescript
// app/api/cron/expire-listings/route.ts
import { db } from '@/lib/db';

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const { rowCount } = await db.query(
    `UPDATE listings SET is_active = false
     WHERE is_active = true AND expires_at < now()`
  );
  
  return Response.json({ ok: true, expired: rowCount });
}
```

```typescript
### 10.3 Backup script (`scripts/backup.sh`)

```bash
#!/bin/bash
set -e
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/home/ubuntu/flatmate/backups
mkdir -p $BACKUP_DIR

# Dump Postgres
docker exec flatmate-postgres-1 pg_dump -U flatmate flatmate | gzip > $BACKUP_DIR/db_$TIMESTAMP.sql.gz

# Keep only last 7 local
find $BACKUP_DIR -name 'db_*.sql.gz' -mtime +7 -delete

# Push to Cloudflare R2 (free 10GB) via rclone
rclone copy $BACKUP_DIR/db_$TIMESTAMP.sql.gz r2:flatmate-backups/
```

Configure `rclone` once with `rclone config` (pick S3-compatible, point at R2 endpoint).

---

## 11. Security Checklist

- [x] Postgres bound to `127.0.0.1` only — never exposed publicly
- [x] DB credentials in `.env`, never committed to git
- [x] Firebase ID tokens verified server-side before phone verification is marked complete
- [x] Rate limiting on auth endpoints (local Redis via `ioredis` + custom sliding-window)
- [x] CSRF: Next.js Server Actions handle this automatically
- [x] XSS: React escapes by default, never use `dangerouslySetInnerHTML` for user content
- [x] SQL injection: always use parameterized queries (`db.query('... $1 ...', [val])`) — never string-concatenate
- [x] Webhook signatures verified (Razorpay HMAC-SHA256)
- [x] Sensitive env vars never exposed to client (only `NEXT_PUBLIC_*` reaches browser)
- [x] HTTPS enforced (Caddy auto-renews Let's Encrypt certs)
- [x] Email domain whitelist (only `@nirmauni.ac.in`)
- [x] Phone number masking — show last 2 digits in admin reports
- [x] Soft delete for listings (set `is_active=false`) — preserves listing audit history
- [x] `fail2ban` watching SSH and Caddy logs — auto-bans brute-force IPs
- [x] OS-level: SSH key-only login, root login disabled, automatic security updates (`unattended-upgrades`)
- [x] Daily encrypted DB backups pushed off-VM (Cloudflare R2)
- [x] `helmet` middleware on Next.js for sane HTTP security headers (CSP, X-Frame-Options, etc.)

### Rate Limiting Setup (local Redis)

```typescript
// lib/rate-limit.ts
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL!);

export async function rateLimit(
  key: string,
  max: number,
  windowSec: number
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const windowStart = now - windowSec * 1000;
  
  // Sliding window using sorted set
  const pipeline = redis.pipeline();
  pipeline.zremrangebyscore(key, 0, windowStart);
  pipeline.zadd(key, now, `${now}-${Math.random()}`);
  pipeline.zcard(key);
  pipeline.expire(key, windowSec);
  
  const results = await pipeline.exec();
  const count = results![2][1] as number;
  
  return { allowed: count <= max, remaining: Math.max(0, max - count) };
}

// Usage:
// await rateLimit(`signup:${ip}`, 5, 3600)        — 5 signups per hour per IP
// await rateLimit(`msg:${userId}`, 60, 60)        — 60 messages per minute per user
```

### `fail2ban` config (`/etc/fail2ban/jail.local`)

```ini
[sshd]
enabled = true
maxretry = 3
bantime = 3600

[caddy-bots]
enabled = true
filter = caddy-bots
logpath = /var/log/caddy/access.log
maxretry = 50
findtime = 60
bantime = 600
```

---

## 12. Folder Structure

The repo holds two deployable units: the Next.js app and the deploy/infra config.

```
flatmate-required/
├── app/                          # Next.js (Dockerfile here)
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── verify-phone/page.tsx  # Firebase phone verification page
│   ├── (dashboard)/
│   │   ├── layout.tsx           # auth-protected
│   │   ├── listings/
│   │   │   ├── page.tsx         # browse
│   │   │   ├── new/page.tsx     # create
│   │   │   └── [id]/page.tsx    # detail
│   │   └── profile/page.tsx
│   ├── (public)/
│   │   ├── page.tsx             # landing
│   │   └── browse/page.tsx      # public listings (limited)
│   ├── api/
│   │   ├── auth/verify-firebase-token/route.ts
│   │   ├── listings/
│   │   ├── donations/
│   │   ├── uploads/
│   │   └── cron/
│   ├── admin/
│   ├── components/
│   │   ├── ui/                  # shadcn components
│   │   ├── listings/
│   │   └── auth/
│   ├── lib/
│   │   ├── db.ts                # pg Pool singleton
│   │   ├── redis.ts             # ioredis singleton
│   │   ├── auth.ts              # Firebase ID token auth helpers
│   │   ├── rate-limit.ts
│   │   ├── validators.ts        # zod schemas
│   │   ├── firebase.ts          # Firebase client config + email/phone auth helpers
│   │   └── firebase-admin.ts    # Firebase Admin SDK verifier
│   ├── middleware.ts            # auth gate on protected routes
│   ├── types/
│   ├── public/
│   ├── Dockerfile
│   ├── package.json
│   └── next.config.js
│
├── db/
│   ├── migrations/              # SQL files, run in order
│   │   ├── 001_users.sql
│   │   ├── 002_listings.sql
│   │   └── ...
│   └── seed.sql                 # dev seed data
│
├── scripts/
│   ├── backup.sh                # nightly DB dump → R2
│   ├── restore.sh
│   └── deploy.sh                # git pull && docker compose up -d --build
│
├── infra/
│   ├── docker-compose.yml
│   ├── Caddyfile
│   ├── .env.example
│   └── fail2ban/
│       └── jail.local
│
└── README.md
```

**Migrations** are plain SQL files run by [`node-pg-migrate`](https://github.com/salsita/node-pg-migrate) or `psql` in order. No Prisma — keeps things simple and you stay close to the SQL.

---

## 13. Environment Variables

`.env` lives in `infra/` next to `docker-compose.yml`. Never commit it.

```env
# --- App ---
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://flatmaterequired.in

# --- Database ---
DATABASE_URL=postgres://flatmate:STRONGPASS@postgres:5432/flatmate
POSTGRES_PASSWORD=STRONGPASS

# --- Redis ---
REDIS_URL=redis://:REDISPASS@redis:6379
REDIS_PASSWORD=REDISPASS

# --- Firebase Authentication ---
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# --- Razorpay ---
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# --- File Storage (Oracle Object Storage) ---
OCI_REGION=ap-mumbai-1
OCI_NAMESPACE=
OCI_ACCESS_KEY=
OCI_SECRET_KEY=

# --- Cron ---
CRON_SECRET=                       # `openssl rand -hex 32`

# --- Backups (Cloudflare R2) ---
R2_ACCESS_KEY=
R2_SECRET_KEY=
R2_BUCKET=flatmate-backups
R2_ENDPOINT=https://<account>.r2.cloudflarestorage.com

# --- Monitoring ---
SENTRY_DSN=
```

Anything starting with `NEXT_PUBLIC_` is shipped to the browser — keep it minimal. Everything else stays server-side.

---

## 14. Deployment Steps

### 14.1 Initial deploy

```bash
# 1. SSH into Oracle VM
ssh -i ~/.ssh/oracle.key ubuntu@<your-ip>

# 2. Clone repo
mkdir -p ~/flatmate && cd ~/flatmate
git clone https://github.com/<you>/flatmate-required.git .

# 3. Configure env
cp infra/.env.example infra/.env
nano infra/.env   # paste your secrets

# 4. Bring up stack
cd infra
docker compose up -d --build

# 5. Run DB migrations
docker compose exec app npm run migrate

# 6. Verify
docker compose ps
docker compose logs -f app
```

### 14.2 DNS + HTTPS

1. Buy `flatmaterequired.in` from Namecheap or GoDaddy (~₹800/year).
2. In your DNS provider, create:
   - `A` record `@` → Oracle public IP
   - `A` record `www` → Oracle public IP
3. Caddy automatically requests Let's Encrypt certs on first hit. No manual SSL setup.

### 14.3 Subsequent deploys

```bash
# scripts/deploy.sh on the VM
cd ~/flatmate
git pull
cd infra
docker compose up -d --build
docker compose exec app npm run migrate
```

For zero-downtime in future: add a second VM behind a load balancer, or use blue-green via Caddy. Not needed for MVP.

### 14.4 Third-party setup

**Razorpay**
- Sign up at razorpay.com, complete KYC (PAN + bank account)
- Get test keys, integrate, switch to live after first test
- For 80G tax-deductible receipts you'd need Section 8 company registration — skip for MVP

**Firebase Authentication**
- Create a Firebase project and enable Email and Phone authentication
- Add `nirmauni.ac.in` to the authorized domains in Firebase
- Register the web app and wire the Firebase client config into the frontend
- Add Firebase Admin SDK credentials to the backend so it can verify ID tokens
- Keep email and phone verification entirely on the client, then POST the Firebase ID token to the backend

**Cloudflare R2 (backups)**
- Free 10GB storage, no egress fees
- Create bucket `flatmate-backups`, generate API token, set up `rclone` on the VM

---

## 15. Testing Strategy

- **Unit tests:** Vitest for utility functions, validators (zod schemas), helpers
- **Integration:** Spin up a separate Postgres+Redis with `docker compose -f docker-compose.test.yml up`, run migrations, run tests against it
- **E2E:** Playwright for signup → login → post-listing flows
- **Manual:** Test Firebase phone verification with real numbers and verify the backend accepts the resulting Firebase ID token

Critical test cases:
- Non-Nirma email blocked at signup
- Firebase phone verification succeeds only when the backend accepts a valid Firebase ID token
- Logged-out user can browse but cannot see phone numbers
- Listing auto-expires after 30 days
- Banned user cannot log in or create listings
- File upload rejects >5MB and non-image MIME types
- Razorpay webhook rejects invalid signatures
- Firebase rejects invalid, expired, or mismatched phone verification tokens

---

## 16. Launch Plan

**Week 1–2:** Schema + Auth (signup, login, Firebase phone verification)
**Week 3:** Listings (CRUD + browse + filters)
**Week 4:** Polish (donations, reports, admin, mobile QA)
**Week 5:** Beta with 20–30 friends, iterate
**Week 6:** Soft launch via WhatsApp groups, hostel notice boards, Insta

---

## 17. Things You'll Underestimate

1. **Oracle "out of capacity" errors** when creating ARM instances in popular regions — be ready to retry for hours, or use [`oci-arm-host-capacity`](https://github.com/hitrov/oci-arm-host-capacity) (open-source script that auto-retries).
2. **Oracle reclaims idle free instances** — if CPU stays under 20% for 7 days straight, Oracle takes the VM back. Real traffic prevents this; if you're testing, run a lightweight cron to keep it busy.
3. **Firebase reCAPTCHA setup** — Firebase phone auth on web requires a working reCAPTCHA flow. Test it on desktop and mobile before launch.
4. **Firebase configuration drift** — email link/password and phone auth need the same Firebase project, authorized domains, and reCAPTCHA setup across environments. Verify production config before launch.
5. **Image sizes** — students will upload 5MB photos straight from their phone. Compress client-side using `browser-image-compression` BEFORE upload, not server-side.
6. **Spam listings** — within a week of launch you'll see fake/duplicate listings. Build the report flow into v1, not v2.
7. **Privacy policy + Terms** — required by India's DPDP Act 2023 when collecting phone numbers. Use a generator (Termly, Iubenda, or even ChatGPT). 30 min job.
8. **Google indexing** — listings should be indexable for SEO ("PG near Nirma University") but phone numbers must NOT be in the rendered HTML for logged-out users (you already handle this in section 7 — verify with View Source).
9. **DB backups must be off-VM** — if Oracle reclaims the instance or the disk dies, local backups die with it. The R2 push in `scripts/backup.sh` is non-negotiable.
10. **Domain SSL setup race** — Caddy needs ports 80 and 443 reachable from the public internet to fetch Let's Encrypt certs. If your iptables/UFW or the OCI security list blocks them, certificates fail and you get a confusing error. Test with `curl -v http://yourdomain` BEFORE pointing real users.
11. **Single point of failure** — one VM means downtime if it crashes. For 10K students this risk is acceptable, but set up **Uptime Kuma** (free, self-hosted) on a different free service like fly.io or even GitHub Actions to ping your VM every 5 min and alert you on Telegram/email.
12. **Log rotation** — Docker logs grow forever by default. Set `max-size: "10m"` and `max-file: "3"` in each service's `logging:` block in `docker-compose.yml`.
13. **Outbound bandwidth** — Oracle's free tier gives 10 TB/month outbound, which is generous, but image-heavy listings can chew through it. Serving photos via OCI Object Storage instead of the VM saves egress.
14. **Time zone** — set the VM to IST so cron and timestamps are predictable: `sudo timedatectl set-timezone Asia/Kolkata`.
15. **Sentry's free tier limit** — 5K errors/month. Sample non-critical errors at 10% to stretch it.
