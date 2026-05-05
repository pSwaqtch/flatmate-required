import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark, ArrowRight, ShieldCheck } from "lucide-react";
import { getServerUser } from "@/lib/auth-helper";
import { db } from "@/lib/db";

export const preferredRegion = "bom1";

export default async function SavedPage() {
  const user = await getServerUser();
  if (!user) redirect("/auth");

  const { rows } = await db.query(
    `
      SELECT l.*,
             u.full_name as poster_name,
             u.avatar_url as poster_avatar,
             u.gender as poster_gender
      FROM bookmarks b
      JOIN listings l ON b.listing_id = l.id
      JOIN users u ON u.id = l.user_id
      WHERE b.user_id = $1 AND l.is_active = true
      ORDER BY b.created_at DESC
    `,
    [user.id]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Saved</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">Saved</h1>
      </div>

      {rows.length === 0 ? (
        <div className="mt-8 rounded-[2rem] border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50">
            <Bookmark className="h-5 w-5 text-slate-950" />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">Nothing saved yet</h2>
          <Link href="/browse" className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white">
            Browse marketplace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-[2rem] border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
            <p className="text-sm font-semibold text-slate-950">{rows.length} saved item{rows.length !== 1 ? "s" : ""}</p>
          </div>
          <div className="divide-y divide-slate-200">
            {rows.map((row) => (
              <Link key={row.id} href={`/listings/${row.id}`} className="group block px-4 py-5 transition-colors hover:bg-slate-50/70">
                <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr_0.6fr] lg:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-500">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Saved from {row.poster_name}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold tracking-tight text-slate-950">{row.title}</h2>
                    <p className="text-sm text-slate-500">{row.location_area}</p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Price</p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                      ₹{(row.rent_share_per_person || row.total_rent || 0).toLocaleString("en-IN")}
                      <span className="ml-1 text-sm font-normal text-slate-500">/mo</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 lg:justify-end">
                    <div className="flex flex-wrap gap-1.5">
                      {(row.highlights || []).slice(0, 2).map((tag: string) => (
                        <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white transition-transform group-hover:translate-x-0.5">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
