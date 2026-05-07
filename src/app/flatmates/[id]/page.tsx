import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, PencilLine, ShieldCheck, Users } from "lucide-react";
import { ItemActions } from "@/components/item-actions";
import { FormattedDate } from "@/components/formatted-date";
import { safeImageUrl } from "@/lib/image-url";
import { FlatmateService } from "@/services/flatmate.service";
import { getServerUser } from "@/lib/auth-helper";

const ROOM_LABEL: Record<string, string> = {
  private: "Private room",
  shared: "Shared room",
  any: "Either",
};

function budgetLabel(min?: number | null, max?: number | null) {
  if (min && max) return `₹${Math.round(min).toLocaleString("en-IN")} - ₹${Math.round(max).toLocaleString("en-IN")}`;
  if (max) return `Up to ₹${Math.round(max).toLocaleString("en-IN")}`;
  if (min) return `From ₹${Math.round(min).toLocaleString("en-IN")}`;
  return "Flexible";
}

function initials(name?: string | null) {
  return (name || "FM")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export const preferredRegion = "bom1";

export default async function FlatmateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getServerUser();
  const { id } = await params;
  const profile = await FlatmateService.getById(id, user?.id || null, Boolean(user?.is_admin));

  if (!profile) {
    redirect("/browse");
  }

  const avatar = safeImageUrl(profile.avatar_url, "");
  const profileInitials = initials(profile.full_name);
  const areas = profile.preferred_areas || [];
  const extras = [...(profile.highlights || []), ...(profile.amenities || [])].slice(0, 8);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/browse?mode=flatmates" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-950">
          <ArrowLeft className="h-4 w-4" />
          Back to flatmates
        </Link>
        {user?.is_admin ? (
          <Link href={`/listings/new/flatmate?profileId=${profile.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
            <PencilLine className="h-3.5 w-3.5" />
            Edit profile
          </Link>
        ) : null}
      </div>

      <div className="grid gap-10 lg:grid-cols-[35%_minmax(0,65%)] lg:items-start">
        <aside className="space-y-6 lg:sticky lg:top-24 lg:pr-10 lg:border-r lg:border-slate-200">
          <div className="space-y-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-100">
                {avatar ? (
                  <Image src={avatar} alt={profile.full_name || ""} fill sizes="80px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-slate-600">
                    {profileInitials}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1
                    className="max-w-full overflow-hidden text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl"
                    style={{
                      display: "-webkit-box",
                      WebkitBoxOrient: "vertical",
                      WebkitLineClamp: 2,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {profile.full_name}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                  {profile.university ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600">
                      {profile.university}
                    </span>
                  ) : null}
                </div>
                {(profile.branch || profile.year_of_study || profile.gender) ? (
                  <p className="mt-2 text-sm text-slate-500">
                    {[profile.branch, profile.year_of_study ? `Year ${profile.year_of_study}` : null, profile.gender].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
              </div>
            </div>

            <p className="text-3xl font-semibold tracking-tight text-slate-950">
              {budgetLabel(profile.budget_min, profile.budget_max)}
              <span className="ml-1 text-base font-normal text-slate-500">/mo</span>
            </p>

            <ItemActions itemId={profile.id} itemType="flatmate" />
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Looking for</p>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Move in</span>
                <span className="text-sm font-medium text-slate-950">
                  {profile.move_in_date ? <FormattedDate date={profile.move_in_date} options={{ month: "short", day: "numeric", year: "numeric" }} /> : "Flexible"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Room</span>
                <span className="text-sm font-medium text-slate-950">{ROOM_LABEL[profile.room_type || "any"] || profile.room_type || "Either"}</span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Areas</span>
                <span className="max-w-[55%] text-right text-sm font-medium text-slate-950">{areas.length ? areas.join(", ") : "Open to nearby areas"}</span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-sm text-slate-500">Phone</span>
                <span className="text-sm font-medium text-slate-950">{profile.share_phone ? "Shared after reveal" : "Kept private"}</span>
              </div>
            </div>
          </div>
        </aside>

        <main className="space-y-8">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600">
                <Users className="h-3.5 w-3.5" />
                {profile.gender_preference === "any" ? "Open to any" : `${profile.gender_preference} only`}
              </span>
              {profile.move_in_date ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5" />
                  <FormattedDate date={profile.move_in_date} options={{ month: "short", day: "numeric" }} />
                </span>
              ) : null}
            </div>

            {profile.about ? (
              <p className="max-w-3xl text-base leading-7 text-slate-600">
                {profile.about}
              </p>
            ) : (
              <p className="max-w-3xl text-base leading-7 text-slate-500">
                No note yet. The profile still gives the main search signals.
              </p>
            )}
          </section>

          <section className="grid gap-4 border-y border-slate-200 py-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Budget</p>
              <p className="text-base font-medium tracking-tight text-slate-950">{budgetLabel(profile.budget_min, profile.budget_max)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Room type</p>
              <p className="text-base font-medium tracking-tight text-slate-950">{ROOM_LABEL[profile.room_type || "any"] || profile.room_type || "Either"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Visibility</p>
              <p className="text-base font-medium tracking-tight text-slate-950">Visible to browse</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Areas</p>
              <p className="text-base font-medium tracking-tight text-slate-950">{areas.length ? areas.slice(0, 3).join(", ") : "Open to nearby areas"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Branch</p>
              <p className="text-base font-medium tracking-tight text-slate-950">{profile.branch || "Not shared"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Year</p>
              <p className="text-base font-medium tracking-tight text-slate-950">{profile.year_of_study ? `Year ${profile.year_of_study}` : "Not shared"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">University</p>
              <p className="text-base font-medium tracking-tight text-slate-950">{profile.university || "Not detected"}</p>
            </div>
          </section>

          {extras.length > 0 && (
            <section className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Signals</p>
              <div className="flex flex-wrap gap-2">
                {extras.map((tag) => (
                  <span key={tag} className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
