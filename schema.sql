-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Types
DO $$ BEGIN
    CREATE TYPE listing_type AS ENUM ('has_flat', 'looking_for_flat', 'broker_lead');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE room_type AS ENUM ('private', 'shared');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE furnishing_type AS ENUM ('furnished', 'semi_furnished', 'unfurnished');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE gender_pref AS ENUM ('male', 'female', 'any');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Users Table
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid text UNIQUE,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  email_verified timestamptz,
  phone text,
  phone_verified boolean DEFAULT false,
  gender text CHECK (gender IN ('male', 'female', 'other')),
  year_of_study int,
  branch text,
  bio text,
  avatar_url text,
  is_banned boolean DEFAULT false,
  is_admin boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT nirma_email_only CHECK (email LIKE '%@nirmauni.ac.in')
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid) WHERE firebase_uid IS NOT NULL;

-- Listings Table
CREATE TABLE IF NOT EXISTS public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type listing_type NOT NULL,
  
  -- Common fields
  title text NOT NULL,
  description text,
  location_area text NOT NULL,
  location_landmark text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  distance_from_campus_km numeric(4,2),
  gender_preference gender_pref DEFAULT 'any',
  move_in_date date,
  
  -- Has-flat specific
  flat_name text,
  total_rent numeric(10,2),
  current_occupants int,
  rent_share_per_person numeric(10,2),
  room_type room_type,
  has_ac boolean,
  furnishing furnishing_type,
  facilities jsonb DEFAULT '[]'::jsonb,
  deposit numeric(10,2),
  bills_included boolean,
  veg_only boolean,
  smoking_allowed boolean,
  
  -- Looking-for-flat specific
  budget_min numeric(10,2),
  budget_max numeric(10,2),
  preferred_areas text[],
  group_size int,
  
  -- Broker-lead specific
  broker_name text,
  broker_phone text,
  
  -- Meta
  photos text[] DEFAULT array[]::text[],
  is_active boolean DEFAULT true,
  views_count int DEFAULT 0,
  expires_at timestamptz DEFAULT (now() + interval '30 days'),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_listings_active ON listings(is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_type ON listings(type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_listings_location ON listings(location_area) WHERE is_active = true;

-- Bookmarks
CREATE TABLE IF NOT EXISTS public.bookmarks (
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  listing_id uuid REFERENCES listings(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);
