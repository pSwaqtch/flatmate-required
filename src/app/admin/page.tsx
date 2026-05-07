import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Home, ShieldCheck, Trash2, UserRound, Users } from "lucide-react";
import { AdminActionButton } from "@/components/admin-actions";
import { getServerAdminUser } from "@/lib/admin-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const preferredRegion = "bom1";

type AdminUserRow = {
  id: string;
  full_name: string;
  email: string | null;
  avatar_url: string | null;
  phone: string | null;
  phone_verified: boolean;
  is_banned: boolean;
  is_admin: boolean;
  created_at: string;
  listings_count: number;
  active_listings_count: number;
  flatmate_profile_id: string | null;
  flatmate_visible: boolean | null;
};

type AdminListingRow = {
  id: string;
  title: string;
  location_area: string;
  type: string;
  total_rent: string | null;
  rent_share_per_person: string | null;
  is_active: boolean;
  created_at: string;
  owner_id: string;
  owner_name: string;
  owner_email: string | null;
};

type AdminFlatmateRow = {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  budget_min: string | null;
  budget_max: string | null;
  preferred_areas: string[];
  is_visible: boolean;
  updated_at: string;
};

type AccountDeletionAuditRow = {
  id: string;
  user_id: string | null;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  deletion_type: string;
  listings_count: number;
  active_listings_count: number;
  had_flatmate_profile: boolean;
  flatmate_profile_visible: boolean;
  created_at: string;
};

type AdminPayload = {
  users: AdminUserRow[];
  listings: AdminListingRow[];
  flatmates: AdminFlatmateRow[];
  deletion_audit: AccountDeletionAuditRow[];
  total_users: number;
  banned_users: number;
  total_listings: number;
  active_listings: number;
  total_flatmates: number;
  visible_flatmates: number;
  deleted_accounts: number;
};

async function getAdminPayload(): Promise<AdminPayload> {
  const { rows } = await db.query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,
      (SELECT COUNT(*)::int FROM users WHERE is_banned = true) AS banned_users,
      (SELECT COUNT(*)::int FROM listings) AS total_listings,
      (SELECT COUNT(*)::int FROM listings WHERE is_active = true) AS active_listings,
      (SELECT COUNT(*)::int FROM flatmate_profiles) AS total_flatmates,
      (SELECT COUNT(*)::int FROM flatmate_profiles WHERE is_visible = true) AS visible_flatmates,
      (SELECT COUNT(*)::int FROM account_deletion_audit) AS deleted_accounts,
      COALESCE((
        SELECT json_agg(row_to_json(user_row) ORDER BY user_row.created_at DESC)
        FROM (
          SELECT u.id, u.full_name, u.email, u.avatar_url, u.phone, u.phone_verified, u.is_banned,
                 u.is_admin, u.created_at,
                 COUNT(l.id)::int AS listings_count,
                 COUNT(l.id) FILTER (WHERE l.is_active = true)::int AS active_listings_count,
                 fp.id AS flatmate_profile_id,
                 fp.is_visible AS flatmate_visible
          FROM users u
          LEFT JOIN listings l ON l.user_id = u.id
          LEFT JOIN flatmate_profiles fp ON fp.user_id = u.id
          GROUP BY u.id, fp.id, fp.is_visible
          ORDER BY u.created_at DESC
          LIMIT 100
        ) user_row
      ), '[]'::json) AS users,
      COALESCE((
        SELECT json_agg(row_to_json(listing_row) ORDER BY listing_row.created_at DESC)
        FROM (
          SELECT l.id, l.title, l.location_area, l.type::text, l.total_rent, l.rent_share_per_person,
                 l.is_active, l.created_at, u.id AS owner_id, u.full_name AS owner_name, u.email AS owner_email
          FROM listings l
          JOIN users u ON u.id = l.user_id
          ORDER BY l.created_at DESC
          LIMIT 100
        ) listing_row
      ), '[]'::json) AS listings,
      COALESCE((
        SELECT json_agg(row_to_json(flatmate_row) ORDER BY flatmate_row.updated_at DESC)
        FROM (
          SELECT fp.id, fp.user_id, u.full_name, u.email, fp.budget_min, fp.budget_max,
                 fp.preferred_areas, fp.is_visible, fp.updated_at
          FROM flatmate_profiles fp
          JOIN users u ON u.id = fp.user_id
          ORDER BY fp.updated_at DESC
          LIMIT 100
        ) flatmate_row
      ), '[]'::json) AS flatmates,
      COALESCE((
        SELECT json_agg(row_to_json(audit_row) ORDER BY audit_row.created_at DESC)
        FROM (
          SELECT id, user_id, email, full_name, phone, deletion_type, listings_count,
                 active_listings_count, had_flatmate_profile, flatmate_profile_visible, created_at
          FROM account_deletion_audit
          ORDER BY created_at DESC
          LIMIT 50
        ) audit_row
      ), '[]'::json) AS deletion_audit
  `);

  return rows[0] as AdminPayload;
}

function money(value: string | null) {
  if (!value) return "No rent";
  return `Rs ${Number(value).toLocaleString("en-IN")}`;
}

function initials(name: string, email: string | null) {
  if (name) return name.split(" ").map((part) => part[0]).slice(0, 2).join("");
  return email?.slice(0, 2).toUpperCase() || "U";
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export default async function AdminPage() {
  const adminUser = await getServerAdminUser();
  if (!adminUser) redirect("/account");

  const payload = await getAdminPayload();
  const stats = [
    { label: "Users", value: payload.total_users, sub: `${payload.banned_users} banned`, icon: UserRound },
    { label: "Listings", value: payload.total_listings, sub: `${payload.active_listings} active`, icon: Home },
    { label: "Flatmate profiles", value: payload.total_flatmates, sub: `${payload.visible_flatmates} visible`, icon: Users },
    { label: "Deleted accounts", value: payload.deleted_accounts, sub: "audit retained", icon: Trash2 },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Manage FlatMate Required</h1>
          <p className="mt-1 text-sm text-slate-500">Review users, listings, flatmate profiles, and moderation state.</p>
        </div>
        <p className="text-xs text-slate-400">Signed in as {adminUser.email}</p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <Icon className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
            <p className="mt-1 text-xs text-slate-400">{sub}</p>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-slate-950">Users</h2>
        <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="divide-y divide-slate-100">
            {payload.users.map((user) => (
              <div key={user.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-100">
                    {user.avatar_url ? (
                      <Image src={user.avatar_url} alt={user.full_name} fill sizes="40px" className="object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-600">
                        {initials(user.full_name, user.email)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-950">{user.full_name}</p>
                      {user.is_admin ? <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[10px] font-semibold text-white">Admin</span> : null}
                      {user.is_banned ? <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">Banned</span> : null}
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">{user.email || "No email"} · {user.phone || "No phone"}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {user.listings_count} listings, {user.active_listings_count} active · Flatmate {user.flatmate_profile_id ? user.flatmate_visible ? "visible" : "hidden" : "not set"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <AdminActionButton
                    endpoint={`/api/admin/users/${user.id}`}
                    body={{ is_banned: !user.is_banned }}
                    label={user.is_banned ? "Unban" : "Ban"}
                    icon="ban"
                    danger={!user.is_banned}
                    confirmMessage={user.is_banned ? undefined : "Ban this user and hide their active content?"}
                  />
                  <AdminActionButton
                    endpoint={`/api/admin/users/${user.id}`}
                    body={{ is_admin: !user.is_admin }}
                    label={user.is_admin ? "Remove admin" : "Make admin"}
                    icon={user.is_admin ? "shield-off" : "shield"}
                    confirmMessage={user.is_admin ? "Remove admin access for this user?" : "Give this user admin access?"}
                  />
                  <AdminActionButton
                    endpoint={`/api/admin/users/${user.id}`}
                    method="DELETE"
                    label="Delete"
                    icon="trash"
                    danger
                    confirmMessage="Delete this user from Firebase and the database? This will also delete their listings and flatmate profile."
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-slate-950">Deleted Accounts</h2>
        <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {payload.deletion_audit.length === 0 ? (
            <div className="p-4 text-sm text-slate-500">No deleted accounts logged yet.</div>
          ) : null}
          {payload.deletion_audit.map((entry) => (
            <div key={entry.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-slate-950">{entry.full_name || "Deleted user"}</p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {entry.deletion_type === "self_service" ? "Self deleted" : "Admin deleted"}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">{entry.email || "No email"} · {entry.phone || "No phone"}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {entry.listings_count} listings, {entry.active_listings_count} active · Flatmate {entry.had_flatmate_profile ? entry.flatmate_profile_visible ? "visible" : "hidden" : "not set"}
                </p>
              </div>
              <p className="text-xs text-slate-400 lg:text-right">{formatDateTime(entry.created_at)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-slate-950">Listings</h2>
        <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {payload.listings.map((listing) => (
            <div key={listing.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/listings/${listing.id}`} className="truncate text-sm font-semibold text-slate-950 hover:underline">
                    {listing.title}
                  </Link>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${listing.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                    {listing.is_active ? "Active" : "Paused"}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">{listing.location_area} · {money(listing.rent_share_per_person || listing.total_rent)}</p>
                <p className="mt-1 text-xs text-slate-400">By {listing.owner_name} · {listing.owner_email}</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                <Link href={`/listings/${listing.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  View
                </Link>
                <Link href={`/listings/${listing.id}/edit`} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                  Edit
                </Link>
                <AdminActionButton
                  endpoint={`/api/admin/listings/${listing.id}`}
                  body={{ is_active: !listing.is_active }}
                  label={listing.is_active ? "Pause" : "Activate"}
                  icon={listing.is_active ? "hide" : "show"}
                />
                <AdminActionButton
                  endpoint={`/api/admin/listings/${listing.id}`}
                  method="DELETE"
                  label="Delete"
                  icon="trash"
                  danger
                  confirmMessage="Delete this listing permanently?"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-slate-950">Flatmate Profiles</h2>
        <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {payload.flatmates.map((profile) => (
            <div key={profile.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/flatmates/${profile.id}`} className="truncate text-sm font-semibold text-slate-950 hover:underline">
                    {profile.full_name}
                  </Link>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${profile.is_visible ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                    {profile.is_visible ? "Visible" : "Hidden"}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">{profile.email || "No email"} · {profile.preferred_areas?.join(", ") || "No areas"}</p>
                <p className="mt-1 text-xs text-slate-400">Budget {money(profile.budget_min)} to {money(profile.budget_max)}</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                <Link href={`/flatmates/${profile.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  View
                </Link>
                <Link href={`/listings/new/flatmate?profileId=${profile.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                  Edit
                </Link>
                <AdminActionButton
                  endpoint={`/api/admin/flatmates/${profile.id}`}
                  body={{ is_visible: !profile.is_visible }}
                  label={profile.is_visible ? "Hide" : "Show"}
                  icon={profile.is_visible ? "hide" : "show"}
                />
                <AdminActionButton
                  endpoint={`/api/admin/flatmates/${profile.id}`}
                  method="DELETE"
                  label="Delete"
                  icon="trash"
                  danger
                  confirmMessage="Delete this flatmate profile permanently?"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
