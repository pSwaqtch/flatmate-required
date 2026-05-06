import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bookmark, ShieldCheck, Home, Users, MapPin, Plus } from "lucide-react";
import { getServerSessionUid } from "@/lib/auth-helper";
import { db } from "@/lib/db";
import Image from "next/image";
import { ListingOwnerActions } from "@/components/listing-owner-actions";
import { FlatmateOwnerActions } from "@/components/flatmate-owner-actions";
import { AccountPhoneVerification } from "@/components/account-phone-verification";
import type { UserProfile, Listing } from "@/types";
import type { FlatmateProfile } from "@/services/flatmate.service";
import { getSupportedUniversityName } from "@/constants";

export const dynamic = "force-dynamic";
export const preferredRegion = "bom1";

type AccountPayload = {
  profile: UserProfile | null;
  listings: Listing[];
  flatmate_profile: FlatmateProfile | null;
  bookmark_count: number;
};

async function getAccountPayload(firebaseUid: string): Promise<AccountPayload | null> {
  const { rows } = await db.query(
    `
      WITH profile AS (
        SELECT *
        FROM users
        WHERE firebase_uid = $1
        LIMIT 1
      )
      SELECT
        row_to_json(p) AS profile,
        COALESCE(
          (
            SELECT json_agg(row_to_json(listing_row) ORDER BY listing_row.created_at DESC)
            FROM (
              SELECT l.*,
                     p.full_name AS poster_name,
                     p.avatar_url AS poster_avatar,
                     p.gender AS poster_gender
              FROM listings l
              WHERE l.user_id = p.id
              ORDER BY l.created_at DESC
            ) listing_row
          ),
          '[]'::json
        ) AS listings,
        (
          SELECT row_to_json(flatmate_row)
          FROM (
            SELECT fp.*,
                   p.full_name,
                   p.avatar_url,
                   p.gender,
                   p.year_of_study,
                   p.branch
            FROM flatmate_profiles fp
            WHERE fp.user_id = p.id
          ) flatmate_row
        ) AS flatmate_profile,
        (
          SELECT COUNT(*)::int
          FROM bookmarks b
          WHERE b.user_id = p.id
        ) AS bookmark_count
      FROM profile p
    `,
    [firebaseUid]
  );

  return (rows[0] as AccountPayload | undefined) || null;
}

export default async function AccountPage() {
  const firebaseUid = await getServerSessionUid();
  if (!firebaseUid) redirect("/auth");

  const account = await getAccountPayload(firebaseUid);
  if (!account?.profile) redirect("/auth");

  const profile = account.profile;
  const listings = account.listings || [];
  const flatmateProfile = account.flatmate_profile;
  const university = getSupportedUniversityName(profile.email);
  const bookmarkCount = Number(account.bookmark_count || 0);
  const hasActiveListing = listings.some((listing) => listing.is_active);
  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((w: string) => w[0]).slice(0, 2).join("")
    : profile.email?.slice(0, 2).toUpperCase();

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="border-b border-slate-100 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
              {profile?.avatar_url ? (
                <Image src={profile.avatar_url} alt={profile.full_name || ""} fill sizes="56px" className="object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-base font-semibold text-slate-600">
                  {initials}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight text-slate-950">
                {profile?.full_name || "New user"}
              </h1>
              <p className="truncate text-sm text-slate-500">{profile.email}</p>
              {university ? (
                <p className="truncate text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {university}
                </p>
              ) : null}
            </div>
          </div>

          <span className={`inline-flex items-center gap-1.5 self-start rounded-full border px-3 py-1 text-xs font-medium ${
            profile?.phone_verified
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-50 text-slate-500"
          }`}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {profile?.phone_verified ? "Verified" : "Unverified"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-slate-100 py-3">
        <div>
          <p className="text-2xl font-semibold text-slate-950">{listings.length}</p>
          <p className="mt-0.5 text-xs text-slate-500">Listings</p>
        </div>
        <div>
          <p className="text-2xl font-semibold text-slate-950">{bookmarkCount}</p>
          <p className="mt-0.5 text-xs text-slate-500">Saved</p>
        </div>
        <div>
          <p className="text-2xl font-semibold text-slate-950">{flatmateProfile?.is_visible ? "On" : "Off"}</p>
          <p className="mt-0.5 text-xs text-slate-500">Flatmate profile</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/saved" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
          <Bookmark className="h-3.5 w-3.5" />
          Saved
        </Link>
        <Link href="/post" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800">
          <ArrowRight className="h-3.5 w-3.5" />
          Post
        </Link>
        {profile.is_admin ? (
          <Link href="/admin" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
        ) : null}
      </div>

      <AccountPhoneVerification initialPhoneNumber={profile.phone} phoneVerified={Boolean(profile.phone_verified)} />

      <section className="mt-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-950">Your listings</h2>
          <Link href="/post" className="text-xs font-medium text-slate-500 transition-colors hover:text-slate-950 flex items-center gap-1">
            <Plus className="h-3 w-3" />
            New
          </Link>
        </div>

        <div className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
          {listings.length === 0 && (
            <div className="py-7 text-center">
              <p className="text-sm text-slate-500">No listings yet.</p>
              <Link href="/post" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors hover:text-slate-950">
                Create your first listing
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {listings.map((listing) => (
            <div key={listing.id} className="flex flex-col gap-3 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/listings/${listing.id}`} className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
                  <Home className="h-4 w-4 text-slate-600" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-950">{listing.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {listing.location_area}
                  </p>
                </div>
              </Link>

              <div className="flex flex-col items-start gap-3 sm:items-end">
                <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                  listing.is_active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-500"
                }`}>
                  {listing.is_active ? "Active" : "Paused"}
                </span>
                <ListingOwnerActions
                  listingId={listing.id}
                  isActive={Boolean(listing.is_active)}
                  compact
                  canResume={!listing.is_active ? !hasActiveListing : true}
                />
              </div>
            </div>
          ))}

          {flatmateProfile ? (
            <div className="flex flex-col gap-3 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/flatmates/${flatmateProfile.id}`} className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
                  <Users className="h-4 w-4 text-slate-600" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-950">Flatmate profile</p>
                  {flatmateProfile?.university ? (
                    <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{flatmateProfile.university}</p>
                  ) : null}
                </div>
              </Link>

              <div className="flex flex-col items-start gap-3 sm:items-end">
                <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                  flatmateProfile.is_visible
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-500"
                }`}>
                  {flatmateProfile.is_visible ? "Visible" : "Hidden"}
                </span>
                <FlatmateOwnerActions profile={flatmateProfile} isVisible={flatmateProfile.is_visible} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
                  <Users className="h-4 w-4 text-slate-600" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-950">Flatmate profile</p>
                  <p className="mt-1 text-xs text-slate-400">Not set up yet</p>
                </div>
              </div>
              <Link href="/listings/new/flatmate" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:self-end">
                Set up <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
