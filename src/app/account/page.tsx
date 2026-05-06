import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowRight, Bookmark, ShieldCheck, Home, Users, MapPin, Plus, Mail, Heart } from "lucide-react";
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

type ListingWithSavedCount = Listing & {
  saved_count: number;
};

type AccountPayload = {
  profile: UserProfile | null;
  listings: ListingWithSavedCount[];
  flatmate_profile: FlatmateProfile | null;
  bookmark_count: number;
};

function AccountRow({
  href,
  icon,
  title,
  subtitle,
  right,
  actions,
}: {
  href: string;
  icon: ReactNode;
  title: ReactNode;
  subtitle: ReactNode;
  right: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="py-4 transition-colors hover:bg-slate-50/70">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 sm:flex sm:items-center sm:justify-between">
        <Link href={href} className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
            {icon}
          </div>
          <div className="min-w-0">
            {title}
            {subtitle}
          </div>
        </Link>

        <div className="flex flex-col items-end gap-3">
          {right}
        </div>
      </div>
      <div className="mt-3">
        {actions}
      </div>
    </div>
  );
}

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
                   p.gender AS poster_gender,
                   COALESCE((
                     SELECT COUNT(*)::int
                     FROM bookmarks b
                     WHERE b.listing_id = l.id
                   ), 0) AS saved_count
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
  const supportEmail = "krupalvirani@gmail.com";
  const supportSubject = encodeURIComponent("FlatMate Required support");
  const supportUsSubject = encodeURIComponent("Support FlatMate Required");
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
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight text-slate-950">
                  {profile?.full_name || "New user"}
                </h1>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  profile?.phone_verified
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-500"
                }`}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {profile?.phone_verified ? "Verified" : "Unverified"}
                </span>
              </div>
              <p className="truncate text-sm text-slate-500">{profile.email}</p>
              {university ? (
                <p className="truncate text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {university}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-950 lg:grid lg:w-full lg:grid-cols-[auto_1fr_auto_1fr_auto] lg:items-center">
              <span className="inline-flex items-center gap-2.5 text-base font-semibold">
                <Home className="h-4 w-4 text-slate-500" />
                {listings.length}
              </span>
              <span className="hidden text-slate-300 lg:block lg:justify-self-center">|</span>
              <span className="inline-flex items-center gap-2.5 text-base font-semibold">
                <Bookmark className="h-4 w-4 text-slate-500" />
                {bookmarkCount}
              </span>
              <span className="hidden text-slate-300 lg:block lg:justify-self-center">|</span>
              <span className="inline-flex items-center gap-2.5 text-base font-semibold">
                <Users className="h-4 w-4 text-slate-500" />
                {flatmateProfile?.is_visible ? "On" : "Off"}
              </span>
            </div>
          </div>
        </div>

      </div>

      {profile.is_admin ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/admin" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
        </div>
      ) : null}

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
            <AccountRow
              key={listing.id}
              href={`/listings/${listing.id}`}
              icon={<Home className="h-4 w-4 text-slate-600" />}
              title={<p className="truncate text-sm font-medium text-slate-950 sm:text-base">{listing.title}</p>}
              subtitle={
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-400 sm:text-sm">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {listing.location_area}
                </p>
              }
              right={
                <>
                  <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                    listing.is_active
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                  }`}>
                    {listing.is_active ? "Active" : "Paused"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500">
                    <Bookmark className="h-3.5 w-3.5" />
                    {listing.saved_count} save{listing.saved_count === 1 ? "" : "s"}
                  </span>
                </>
              }
              actions={
                <ListingOwnerActions
                  listingId={listing.id}
                  isActive={Boolean(listing.is_active)}
                  compact
                  canResume={!listing.is_active ? !hasActiveListing : true}
                />
              }
            />
          ))}

          {flatmateProfile ? (
            <AccountRow
              href={`/flatmates/${flatmateProfile.id}`}
              icon={<Users className="h-4 w-4 text-slate-600" />}
              title={<p className="truncate text-sm font-medium text-slate-950">Flatmate profile</p>}
              subtitle={
                flatmateProfile?.university ? (
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{flatmateProfile.university}</p>
                ) : null
              }
              right={
                <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                  flatmateProfile.is_visible
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-500"
                }`}>
                  {flatmateProfile.is_visible ? "Visible" : "Hidden"}
                </span>
              }
              actions={<FlatmateOwnerActions profile={flatmateProfile} isVisible={flatmateProfile.is_visible} />}
            />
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

      <section className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-5">
        <p className="text-sm font-semibold tracking-tight text-slate-950">Need help or want to help the project?</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <a
            href={`mailto:${supportEmail}?subject=${supportSubject}`}
            className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 transition-colors hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Mail className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-950">Contact us for support</p>
                <p className="text-xs text-slate-500">Email the team with issues or questions.</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </a>

          <a
            href={`mailto:${supportEmail}?subject=${supportUsSubject}`}
            className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 transition-colors hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Heart className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-950">Support us</p>
                <p className="text-xs text-slate-500">Reach out to contribute, partner, or share feedback.</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </a>
        </div>
      </section>
    </div>
  );
}
