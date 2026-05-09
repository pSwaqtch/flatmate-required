import Link from "next/link";
import type { ComponentType } from "react";
import { ArrowRight, NotebookText, Home, Users, GraduationCap } from "lucide-react";
import { HomeSearch } from "@/components/home-search";
import { ListingsMap } from "@/components/listings-map";
import { Button } from "@/components/ui/button";
import { SUPPORTED_UNIVERSITIES } from "@/constants";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const preferredRegion = "bom1";

type LandingStats = {
  total_users: number;
  total_listings: number;
  total_flat_profiles: number;
  active_listings: number;
  visible_flat_profiles: number;
};

async function getLandingStats(): Promise<LandingStats> {
  const { rows } = await db.query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,
      (SELECT COUNT(*)::int FROM listings) AS total_listings,
      (SELECT COUNT(*)::int FROM flatmate_profiles) AS total_flat_profiles,
      (SELECT COUNT(*)::int FROM listings WHERE is_active = true) AS active_listings,
      (SELECT COUNT(*)::int FROM flatmate_profiles WHERE is_visible = true) AS visible_flat_profiles
  `);

  return rows[0] as LandingStats;
}

function formatCount(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
}) {
  const Icon = icon;

  return (
    <div className="rounded-[1.5rem] border border-slate-200 bg-white/90 px-4 py-5 shadow-[0_20px_50px_rgba(15,23,42,0.06)] backdrop-blur sm:px-5 sm:py-6">
      <div className="grid grid-cols-[auto_1fr] items-center gap-3 sm:gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium leading-none text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl md:text-4xl">
            {formatCount(value)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function LandingPage() {
  const stats = await getLandingStats();

  return (
    <div className="bg-transparent">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <h1 className="mb-8 text-4xl font-semibold tracking-tight text-slate-950 md:text-6xl md:leading-[0.95]">
          Find a flat, or the person who should live in it.
        </h1>

        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-stretch">
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <StatCard
                label="Users"
                value={stats.total_users}
                icon={Users}
              />
              <StatCard
                label="Listings"
                value={stats.total_listings}
                icon={Home}
              />
              <StatCard
                label="Flat profiles"
                value={stats.total_flat_profiles}
                icon={NotebookText}
              />
              <StatCard
                label="Universities"
                value={SUPPORTED_UNIVERSITIES.length}
                icon={GraduationCap}
              />
            </div>

            <div className="max-w-2xl">
              <HomeSearch />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/browse?mode=flats">
                <Button className="h-11 rounded-full bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800">
                  Browse flats
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/post">
                <Button variant="outline" className="h-11 rounded-full border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <NotebookText className="h-4 w-4" />
                  Post something
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-500">
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1">Verified access</span>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1">Location first</span>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1">Student only</span>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="flex min-h-[620px] flex-col flex-1 rounded-[1.75rem] border border-slate-200 bg-white p-3 sm:p-4">
              <div className="flex items-center justify-between px-1 pb-3">
                <p className="text-sm font-semibold text-slate-950">Live campus map</p>
                <Link href="/browse" className="text-xs font-semibold text-slate-600 hover:text-slate-950">
                  Open browse
                </Link>
              </div>
              <ListingsMap showNavigation />
            </div>
          </div>
        </div>

        <footer className="mt-8 rounded-[1.75rem] border border-slate-200 bg-white px-5 py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-slate-950">Supported universities</p>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_UNIVERSITIES.map((university) => (
                <span key={university.emailDomain} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                  {university.name}
                </span>
              ))}
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
