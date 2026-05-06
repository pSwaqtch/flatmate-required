-- FlatMate Required — database schema
-- Applied automatically on first Postgres container start via docker-entrypoint-initdb.d

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Types ──────────────────────────────────────────────────────────────────

CREATE TYPE furnishing_type AS ENUM ('furnished', 'semi_furnished', 'unfurnished');
CREATE TYPE gender_pref     AS ENUM ('male', 'female', 'any');
CREATE TYPE listing_type    AS ENUM ('has_flat', 'looking_for_flat', 'broker_lead');
CREATE TYPE room_type       AS ENUM ('private', 'shared');

-- ── Users ──────────────────────────────────────────────────────────────────

CREATE TABLE users (
    id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    firebase_uid    text UNIQUE,
    full_name       text NOT NULL,
    email           text UNIQUE,
    email_verified  timestamptz,
    phone           text,
    phone_verified  boolean DEFAULT false,
    gender          text CHECK (gender = ANY (ARRAY['male','female','other'])),
    year_of_study   integer,
    branch          text,
    bio             text,
    avatar_url      text,
    is_banned       boolean DEFAULT false,
    is_admin        boolean DEFAULT false,
    created_at      timestamptz DEFAULT now(),
    updated_at      timestamptz DEFAULT now(),
    CONSTRAINT supported_email_only CHECK (
        email IS NULL
        OR email LIKE '%@nirmauni.ac.in'
        OR email LIKE '%@adaniuni.ac.in'
        OR lower(email) = 'krupalvirani@gmail.com'
    )
);

CREATE INDEX idx_users_email        ON users (email);
CREATE INDEX idx_users_firebase_uid ON users (firebase_uid) WHERE firebase_uid IS NOT NULL;

-- ── Account deletion audit ────────────────────────────────────────────────

CREATE TABLE account_deletion_audit (
    id                       uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id                  uuid,
    firebase_uid             text,
    email                    text,
    full_name                text,
    phone                    text,
    deletion_type            text NOT NULL CHECK (deletion_type = ANY (ARRAY['self_service','admin'])),
    deleted_by_user_id       uuid,
    deleted_by_firebase_uid  text,
    listings_count           integer DEFAULT 0 NOT NULL,
    active_listings_count    integer DEFAULT 0 NOT NULL,
    had_flatmate_profile     boolean DEFAULT false NOT NULL,
    flatmate_profile_visible boolean DEFAULT false NOT NULL,
    created_at               timestamptz DEFAULT now()
);

CREATE INDEX idx_account_deletion_audit_created_at ON account_deletion_audit (created_at DESC);
CREATE INDEX idx_account_deletion_audit_email ON account_deletion_audit (email);

-- ── Listings ───────────────────────────────────────────────────────────────

CREATE TABLE listings (
    id                      uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id                 uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type                    listing_type NOT NULL,
    title                   text NOT NULL,
    description             text,
    location_area           text NOT NULL,
    location_landmark       text,
    location_link           text,
    latitude                numeric(9,6),
    longitude               numeric(9,6),
    distance_from_campus_km numeric(4,2),
    gender_preference       gender_pref DEFAULT 'any',
    move_in_date            date,
    total_rent              numeric(10,2),
    rent_share_per_person   numeric(10,2),
    size                    text NOT NULL,
    room_type               room_type,
    furnishing              furnishing_type,
    deposit                 numeric(10,2),
    broker_phone            text,
    photos                  text[] DEFAULT '{}',
    share_phone             boolean DEFAULT true,
    amenities               text[] DEFAULT '{}',
    highlights              text[] DEFAULT '{}',
    is_active               boolean DEFAULT true,
    views_count             integer DEFAULT 0,
    expires_at              timestamptz DEFAULT (now() + interval '30 days'),
    created_at              timestamptz DEFAULT now(),
    updated_at              timestamptz DEFAULT now()
);

CREATE INDEX idx_listings_active   ON listings (is_active, created_at DESC);
CREATE INDEX idx_listings_type     ON listings (type) WHERE is_active = true;
CREATE INDEX idx_listings_location ON listings (location_area) WHERE is_active = true;
CREATE INDEX idx_listings_active_rent_share ON listings (rent_share_per_person) WHERE is_active = true;
CREATE INDEX idx_listings_active_total_rent ON listings (total_rent) WHERE is_active = true;
CREATE INDEX idx_listings_active_size       ON listings (size) WHERE is_active = true;
CREATE INDEX idx_listings_active_gender     ON listings (gender_preference) WHERE is_active = true;
CREATE INDEX idx_listings_active_room_type  ON listings (room_type) WHERE is_active = true;
CREATE INDEX idx_listings_amenities_gin     ON listings USING gin (amenities) WHERE is_active = true;
CREATE INDEX idx_listings_highlights_gin    ON listings USING gin (highlights) WHERE is_active = true;

-- ── Flatmate profiles ──────────────────────────────────────────────────────

CREATE TABLE flatmate_profiles (
    id                uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id           uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    is_visible        boolean DEFAULT true,
    budget_min        numeric(10,2),
    budget_max        numeric(10,2),
    preferred_areas   text[] DEFAULT '{}',
    gender_preference text DEFAULT 'any',
    move_in_date      date,
    room_type         text,
    about             text,
    share_phone       boolean DEFAULT true,
    amenities         text[] DEFAULT '{}',
    highlights        text[] DEFAULT '{}',
    created_at        timestamptz DEFAULT now(),
    updated_at        timestamptz DEFAULT now()
);

CREATE INDEX idx_flatmate_profiles_visible ON flatmate_profiles (is_visible) WHERE is_visible = true;
CREATE INDEX idx_flatmate_profiles_budget  ON flatmate_profiles (budget_max) WHERE is_visible = true;
CREATE INDEX idx_flatmate_profiles_gender  ON flatmate_profiles (gender_preference) WHERE is_visible = true;
CREATE INDEX idx_flatmate_profiles_areas_gin ON flatmate_profiles USING gin (preferred_areas) WHERE is_visible = true;

-- ── Bookmarks ──────────────────────────────────────────────────────────────

CREATE TABLE bookmarks (
    user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    created_at timestamptz DEFAULT now(),
    PRIMARY KEY (user_id, listing_id)
);

-- ── Rate limits ────────────────────────────────────────────────────────────

CREATE TABLE rate_limits (
    key       text PRIMARY KEY,
    points    integer DEFAULT 0 NOT NULL,
    expire_at timestamptz NOT NULL
);
