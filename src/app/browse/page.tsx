import { BrowseModeSwitch } from "@/components/browse-mode-switch";
import { BrowseFilters } from "@/components/browse-filters";
import { BrowseResults } from "@/components/browse-results";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { getServerUser } from "@/lib/auth-helper";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const user = await getServerUser();
  const mode = params.mode === "flatmates" ? "flatmates" : "flats";
  const q = typeof params.q === "string" ? params.q : "";
  const area = typeof params.area === "string" ? params.area : q || undefined;
  const gender = typeof params.gender === "string" ? params.gender : undefined;
  const roomType = typeof params.room_type === "string" ? params.room_type : undefined;
  const budgetMax = typeof params.budget_max === "string" && params.budget_max ? Number(params.budget_max) : undefined;
  const ac = params.ac === "true";
  const veg = params.veg === "true";

  const listingFilters = {
    gender,
    area,
    budget_max: budgetMax,
    ac,
    veg_only: veg,
    room_type: roomType,
    exclude_user_id: user?.id,
  };

  const flatmateFilters = {
    area,
    budget_max: budgetMax,
    gender,
    exclude_user_id: user?.id,
    viewer_gender: user?.gender || undefined,
  };

  const [listings, flatmates] = await Promise.all([
    ListingService.getAll(listingFilters),
    FlatmateService.getAll(flatmateFilters),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Browse</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">Browse</h1>
          </div>

          <BrowseModeSwitch />
        </div>

        <BrowseFilters />
      </section>

      <section className="mt-8">
        <BrowseResults
          mode={mode}
          listings={listings}
          flatmates={flatmates}
        />
      </section>
    </div>
  );
}
