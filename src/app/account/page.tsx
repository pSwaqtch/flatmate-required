import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bookmark, CheckCircle2, ShieldCheck, Home, Users } from "lucide-react";
import { getServerUser } from "@/lib/auth-helper";
import { UserService } from "@/services/user.service";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { db } from "@/lib/db";
import Image from "next/image";

export default async function AccountPage() {
  const user = await getServerUser();
  if (!user) redirect("/auth");

  const [profile, listings, flatmateProfile, bookmarksResult] = await Promise.all([
    UserService.getById(user.id),
    ListingService.getByUserId(user.id),
    FlatmateService.getByUserId(user.id),
    db.query(
      `
        SELECT COUNT(*)::int as count
        FROM bookmarks b
        WHERE b.user_id = $1
      `,
      [user.id]
    ),
  ]);

  const bookmarkCount = Number(bookmarksResult.rows[0]?.count || 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Account</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">Account</h1>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/post" className="inline-flex h-11 items-center gap-2 rounded-full bg-slate-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800">
              <ArrowRight className="h-4 w-4" />
              Create a post
            </Link>
            <Link href="/saved" className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
              <Bookmark className="h-4 w-4" />
              Saved items
            </Link>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Listings</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{listings.length}</p>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Saved</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{bookmarkCount}</p>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Flatmate</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{flatmateProfile ? "On" : "Off"}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-2">
            <div className="rounded-[1.25rem] border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  {profile?.avatar_url ? (
                    <Image src={profile.avatar_url} alt={profile.full_name || "Profile"} fill className="object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-slate-600">
                      {profile?.full_name?.slice(0, 1) || user.email?.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-950">{profile?.full_name || "New user"}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" />
                {profile?.phone_verified ? "Phone verified" : "Phone not verified"}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[1.25rem] border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-950">Next move</p>
              <Link href="/post" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-950 px-4 py-2 text-xs font-semibold text-white">
                <ArrowRight className="h-3.5 w-3.5" />
                Create
              </Link>
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Home className="h-4 w-4" />
              </div>
              <p className="text-sm font-semibold text-slate-950">Your listings</p>
            </div>

            <div className="mt-5 divide-y divide-slate-200">
              {listings.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">No listings yet.</p>
              ) : (
                listings.map((listing) => (
                  <Link key={listing.id} href={`/item/${listing.id}`} className="flex items-center justify-between gap-4 py-4 transition-colors hover:bg-slate-50/70">
                    <div>
                      <p className="font-medium text-slate-950">{listing.title}</p>
                      <p className="text-xs text-slate-500">{listing.location_area}</p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-xs font-medium ${listing.is_active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-500"}`}>
                      {listing.is_active ? "Active" : "Paused"}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Users className="h-4 w-4" />
              </div>
              <p className="text-sm font-semibold text-slate-950">Flatmate profile</p>
            </div>

            {flatmateProfile ? (
              <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-4">
                <p className="font-medium text-slate-950">Profile published</p>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                No flatmate profile yet.
              </div>
            )}
          </section>
        </aside>
      </section>
    </div>
  );
}
