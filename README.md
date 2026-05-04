# FlatMate. - Nirma University Housing Platform

A secure, high-performance housing and flatmate matching platform designed specifically for Nirma University students.

## 🚀 Core Features
- **Dual Matching**: Browse physical rooms (Flats) or find people looking for rooms (FlatMates).
- **Verified Access**: Exclusive login via Nirma Google ID (`@nirmauni.ac.in`).
- **Secure Profiles**: Manage visibility, preferences (budget, veg/non-veg, AC), and verified phone numbers.
- **Embedded Maps**: Precise location pinning using interactive Leaflet/OpenStreetMap integration.
- **Search & Filter**: Real-time filtering by area, budget, gender, and amenities.

## 🛠 Tech Stack
- **Frontend**: Next.js 15 (App Router), React, Tailwind CSS, Lucide Icons.
- **Backend**: Next.js API Routes (Serverless ready).
- **Database**: PostgreSQL (Raw SQL with Parameterized Queries).
- **Auth**: Firebase Authentication (Google OAuth + Phone OTP).
- **Validation**: Zod (Strict schema-based input validation).

## 🛡 Security Architecture
Built to withstand curiosity-driven testing from tech-savvy students:
- **Rate Limiting**: Database-backed rate limiting on sensitive actions (Posting, Profile updates).
- **IDOR Protection**: Strict ownership verification on all `UPDATE` and `DELETE` operations.
- **CSRF & XSS Protection**: Leverages HttpOnly, Secure session cookies and React's default string escaping.
- **SQLi Prevention**: 100% usage of parameterized queries across the service layer.
- **Input Validation**: Strict Zod schemas enforce data types and lengths before processing.

## 📁 Project Structure
- `/src/services`: **Business Logic Layer**. Isolated database queries and logic.
- `/src/app/api`: **API Gateway**. Handles routing, auth checks, and rate limiting.
- `/src/components`: **UI Primitives**. Reusable React components (Shadcn/UI based).
- `/src/lib`: **Core Utilities**. Database clients, auth helpers, and validation schemas.

## 🚦 Getting Started
1. Install dependencies: `npm install`
2. Set up environment variables in `.env.local` (Firebase & Database credentials).
3. Start development: `npm run dev`

## 🐳 Deployment (Docker)

```bash
# Development
docker compose up

# Production
cp infra/.env.example infra/.env
# Edit infra/.env with your secrets
docker compose up -d --build
```

### Files Added
- `Dockerfile` - Containerized Next.js app
- `docker-compose.yml` - Full stack (app + postgres + Caddy)
- `infra/Caddyfile` - Reverse proxy with auto-SSL
- `scripts/deploy.sh` - Deployment script
- `scripts/backup.sh` - Database backup script
- `infra/.env.example` - Environment template

---
*Created with security and student needs in mind.*
