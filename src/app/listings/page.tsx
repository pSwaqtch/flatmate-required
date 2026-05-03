import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { ListingCardRow } from "@/components/listing-card-row";
import { FlatmateCard } from "@/components/flatmate-card";
import { X, Home, Users, LayoutGrid, List } from "lucide-react";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterContent } from "@/components/filter-content";
import { AreaSearchInput } from "@/components/area-search-input";
import { getServerUser } from "@/lib/auth-helper";
import { SlidersHorizontal } from "lucide-react";

type BrowseTab = "flats" | "flatmates";
type ViewMode = "grid" | "list";

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const user = await getServerUser();
  const tab: BrowseTab = params.tab === "flatmates" ? "flatmates" : "flats";
  const view: ViewMode = params.view === "list" ? "list" : "grid";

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
        viewer_gender: user?.gender || undefined,
      });
    }
  } catch (error) {
    console.error("Error fetching browse data:", error);
    hasError = true;
  }

  const buildLink = (overrides: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { tab, view, ...Object.fromEntries(
      Object.entries(params).filter(([, v]) => typeof v === "string") as [string, string][]
    ), ...overrides };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/listings?${p.toString()}`;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Search bar */}
        <div className="mb-6">
          <AreaSearchInput />
        </div>

        {/* Tab row + view toggle */}
        <div className="flex items-center justify-between mb-6 gap-4">
          <div className="flex gap-1.5">
            <Link href={buildLink({ tab: "flats" })}>
              <button
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all ${
                  tab === "flats"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-white text-muted-foreground border border-border hover:bg-muted"
                }`}
              >
                <Home className="h-4 w-4" />
                Flats
              </button>
            </Link>
            <Link href={buildLink({ tab: "flatmates" })}>
              <button
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all ${
                  tab === "flatmates"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-white text-muted-foreground border border-border hover:bg-muted"
                }`}
              >
                <Users className="h-4 w-4" />
                FlatMates
              </button>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile filter */}
            <Sheet>
              <SheetTrigger className="lg:hidden h-9 rounded-xl flex items-center gap-2 border border-border px-3 bg-white text-sm font-medium hover:bg-muted transition-colors">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[80vh] rounded-t-2xl border-none">
                <SheetHeader className="mb-6">
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <FilterContent />
              </SheetContent>
            </Sheet>

            {/* View toggle */}
            <div className="flex items-center bg-white border border-border rounded-xl overflow-hidden">
              <Link href={buildLink({ view: "grid" })}>
                <button
                  className={`p-2 transition-colors ${view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
                  title="Grid view"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </Link>
              <Link href={buildLink({ view: "list" })}>
                <button
                  className={`p-2 transition-colors ${view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
                  title="List view"
                >
                  <List className="h-4 w-4" />
                </button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Filters — desktop */}
          <aside className="hidden lg:block space-y-8 h-fit sticky top-24">
            <div className="bg-white p-5 rounded-xl border border-border shadow-sm">
              <FilterContent />
            </div>
          </aside>

          {/* Content */}
          <div className="lg:col-span-3">
            {hasError ? (
              <div className="bg-white rounded-xl border border-red-100 py-24 text-center px-6">
                <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <X className="h-8 w-8 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Connection Error</h3>
                <p className="text-muted-foreground max-w-xs mx-auto text-sm">
                  We couldn't connect to the database.
                </p>
              </div>
            ) : tab === "flats" ? (
              listings.length > 0 ? (
                view === "grid" ? (
                  <div className="grid xl:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-5">
                    {listings.map((listing: any) => (
                      <ListingCard key={listing.id} listing={listing} />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {listings.map((listing: any) => (
                      <ListingCardRow key={listing.id} listing={listing} />
                    ))}
                  </div>
                )
              ) : (
                <EmptyState emoji="🏠" title="No flat listings found" message="Try adjusting your filters, or check back later." />
              )
            ) : flatmates.length > 0 ? (
              <div className="grid xl:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-5">
                {flatmates.map((profile: any) => (
                  <FlatmateCard key={profile.id} profile={profile} />
                ))}
              </div>
            ) : (
              <EmptyState emoji="👥" title="No flatmate seekers yet" message="No one has set themselves as looking for a flat yet." />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ emoji, title, message }: { emoji: string; title: string; message: string }) {
  return (
    <div className="bg-white rounded-xl border border-dashed border-border py-24 text-center px-6">
      <p className="text-5xl mb-4">{emoji}</p>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-muted-foreground text-sm max-w-xs mx-auto">{message}</p>
    </div>
  );
}
