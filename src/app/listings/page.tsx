import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { ListingCardRow } from "@/components/listing-card-row";
import { FlatmateCard } from "@/components/flatmate-card";
import { InlineFilters, AreaSearch } from "@/components/inline-filters";
import { X, Home, Users, LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterContent } from "@/components/filter-content";
import { getServerUser } from "@/lib/auth-helper";

type BrowseTab = "flats" | "flatmates";
type ViewMode  = "grid" | "list";

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const user   = await getServerUser();

  const tab:  BrowseTab = params.tab  === "flatmates" ? "flatmates" : "flats";
  const view: ViewMode  = params.view === "list"      ? "list"      : "grid";

  const str = (k: string) => (typeof params[k] === "string" ? params[k] as string : undefined);

  const filters = {
    gender:          str("gender"),
    budget_max:      str("budget_max") ? Number(str("budget_max")) : undefined,
    area:            str("area"),
    ac:              params.ac  === "true",
    veg_only:        params.veg === "true",
    room_type:       str("room_type"),
    exclude_user_id: user?.id,
  };

  let listings:  any[] = [];
  let flatmates: any[] = [];
  let hasError = false;

  try {
    if (tab === "flats") {
      listings = await ListingService.getAll(filters);
    } else {
      flatmates = await FlatmateService.getAll({
        ...filters,
        viewer_gender: user?.gender || undefined,
      });
    }
  } catch (error) {
    console.error("Error fetching browse data:", error);
    hasError = true;
  }

  const buildLink = (overrides: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = {
      tab, view,
      ...Object.fromEntries(
        Object.entries(params).filter(([, v]) => typeof v === "string") as [string, string][]
      ),
      ...overrides,
    };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/listings?${p.toString()}`;
  };

  const activeFilterCount = [
    filters.gender, filters.area, filters.budget_max,
    filters.ac, filters.veg_only, filters.room_type,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Control bar */}
        <div className="flex flex-col gap-3 mb-6">

          {/* Row 1: tabs + mobile filter + view toggle */}
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 shrink-0">
              <Link href={buildLink({ tab: "flats" })}>
                <button className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all ${
                  tab === "flats"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-white text-muted-foreground border border-border hover:bg-muted"
                }`}>
                  <Home className="h-4 w-4" /> Flats
                </button>
              </Link>
              <Link href={buildLink({ tab: "flatmates" })}>
                <button className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all ${
                  tab === "flatmates"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-white text-muted-foreground border border-border hover:bg-muted"
                }`}>
                  <Users className="h-4 w-4" /> FlatMates
                </button>
              </Link>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <div className="hidden sm:block">
                <AreaSearch />
              </div>
              {/* Mobile filter sheet */}
              <Sheet>
                <SheetTrigger className="sm:hidden h-8 rounded-full flex items-center gap-2 border border-border px-3 bg-white text-xs font-semibold hover:bg-muted transition-colors relative">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-primary text-[10px] text-white font-bold flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                </SheetTrigger>
                <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl border-none overflow-y-auto">
                  <SheetHeader className="mb-4">
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <FilterContent tab={tab} />
                </SheetContent>
              </Sheet>

              {/* View toggle — flats only */}
              {tab === "flats" && (
                <div className="flex items-center bg-white border border-border rounded-xl overflow-hidden">
                  <Link href={buildLink({ view: "grid" })}>
                    <button className={`p-2 transition-colors ${view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`} title="Grid view">
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                  </Link>
                  <Link href={buildLink({ view: "list" })}>
                    <button className={`p-2 transition-colors ${view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`} title="List view">
                      <List className="h-4 w-4" />
                    </button>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: inline filters (desktop only) */}
          <div className="hidden sm:block">
            <InlineFilters tab={tab} />
          </div>
        </div>

        {/* Result count */}
        {!hasError && (
          <p className="text-xs text-muted-foreground mb-4">
            {tab === "flats"
              ? `${listings.length} listing${listings.length !== 1 ? "s" : ""}`
              : `${flatmates.length} seeker${flatmates.length !== 1 ? "s" : ""}`}
            {activeFilterCount > 0 && " matching your filters"}
          </p>
        )}

        {/* Results */}
        {hasError ? (
          <div className="bg-white rounded-xl border border-red-100 py-24 text-center px-6">
            <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="h-8 w-8 text-red-400" />
            </div>
            <h3 className="text-lg font-semibold mb-1">Connection Error</h3>
            <p className="text-muted-foreground text-sm max-w-xs mx-auto">Could not connect to the database.</p>
          </div>
        ) : tab === "flats" ? (
          listings.length > 0 ? (
            view === "grid" ? (
              <div className="grid lg:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-5">
                {listings.map((l: any) => <ListingCard key={l.id} listing={l} />)}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {listings.map((l: any) => <ListingCardRow key={l.id} listing={l} />)}
              </div>
            )
          ) : (
            <EmptyState emoji="🏠" title="No flat listings found" message="Try adjusting your filters, or check back later." />
          )
        ) : (
          flatmates.length > 0 ? (
            <div className="grid lg:grid-cols-2 sm:grid-cols-1 gap-5">
              {flatmates.map((p: any) => <FlatmateCard key={p.id} profile={p} />)}
            </div>
          ) : (
            <EmptyState emoji="👥" title="No flatmate seekers found" message="Try adjusting your filters, or check back later." />
          )
        )}
      </div>
    </div>
  );
}

function EmptyState({ emoji, title, message }: { emoji: string; title: string; message: string }) {
  return (
    <div className="bg-white rounded-xl border border-dashed border-border py-24 text-center px-6">
      <p className="text-5xl mb-4">{emoji}</p>
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-muted-foreground text-sm max-w-xs mx-auto">{message}</p>
    </div>
  );
}
