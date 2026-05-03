import React from "react";
import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { FlatmateCard } from "@/components/flatmate-card";
import { Button } from "@/components/ui/button";
import { Search, Filter, X, Home, Users } from "lucide-react";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterContent } from "@/components/filter-content";
import { AreaSearchInput } from "@/components/area-search-input";
import { getServerUser } from "@/lib/auth-helper";

type BrowseTab = "flats" | "flatmates";

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const user = await getServerUser();
  const tab: BrowseTab = params.tab === "flatmates" ? "flatmates" : "flats";

  const filters = {
    gender: typeof params.gender === "string" ? params.gender : undefined,
    budget_max: typeof params.budget_max === "string" ? Number(params.budget_max) : undefined,
    area: typeof params.area === "string" ? params.area : undefined,
    ac: params.ac === "true",
    exclude_user_id: user?.id,
  };

  let listings: any[] = [];
  let flatmates: any[] = [];
  let hasError = false;

  try {
    if (tab === "flats") {
      listings = await ListingService.getAll(filters);
    } else {
      flatmates = await FlatmateService.getAll({
        ...filters,
        viewer_gender: user?.gender || undefined
      });
    }
  } catch (error) {
    console.error("Error fetching browse data:", error);
    hasError = true;
  }

  const tabLink = (t: BrowseTab) => {
    const p = new URLSearchParams();
    p.set("tab", t);
    if (params.area && typeof params.area === "string") p.set("area", params.area);
    return `/listings?${p.toString()}`;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Browse</h1>
            <p className="text-slate-500 font-medium">
              {tab === "flats"
                ? "Find your next flat near Nirma University"
                : "Find a flatmate who's already looking"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <AreaSearchInput />
            <Sheet>
              <SheetTrigger className="h-11 rounded-xl lg:hidden flex items-center gap-2 border border-slate-200 px-4 bg-white text-sm font-medium hover:bg-slate-100 transition-colors">
                <Filter className="h-4 w-4" />
                Filters
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[80vh] rounded-t-[32px] border-none">
                <SheetHeader className="mb-6">
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <FilterContent />
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          <Link href={tabLink("flats")}>
            <button
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-sm transition-all ${
                tab === "flats"
                  ? "bg-slate-900 text-white shadow-lg"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Home className="h-4 w-4" />
              Flats
            </button>
          </Link>
          <Link href={tabLink("flatmates")}>
            <button
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-sm transition-all ${
                tab === "flatmates"
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Users className="h-4 w-4" />
              FlateMates
            </button>
          </Link>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Filters (Desktop) */}
          <aside className="hidden lg:block space-y-8 h-fit sticky top-24">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <FilterContent />
            </div>
          </aside>

          {/* Content */}
          <div className="lg:col-span-3">
            {hasError ? (
              <div className="bg-white rounded-3xl border border-red-100 py-24 text-center px-6">
                <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <X className="h-10 w-10 text-red-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Connection Error</h3>
                <p className="text-slate-500 max-w-xs mx-auto font-medium">
                  We couldn't connect to the database.
                </p>
              </div>
            ) : tab === "flats" ? (
              listings.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-6">
                  {listings.map((listing: any) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Home className="h-10 w-10 text-slate-300" />}
                  title="No flat listings found"
                  message="Try adjusting your filters, or check back later."
                />
              )
            ) : flatmates.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {flatmates.map((profile: any) => (
                  <FlatmateCard key={profile.id} profile={profile} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Users className="h-10 w-10 text-slate-300" />}
                title="No flatmate seekers yet"
                message="No one has set themselves as looking for a flat yet."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  message,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
}) {
  return (
    <div className="bg-white rounded-3xl border border-dashed border-slate-200 py-24 text-center">
      <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-500 max-w-xs mx-auto font-medium">{message}</p>
    </div>
  );
}
