import React from "react";
import { ListingCard } from "@/components/listing-card";
import { Button } from "@/components/ui/button";
import { Search, Filter, X } from "lucide-react";
import { ListingService } from "@/services/listing.service";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FilterContent } from "@/components/filter-content";
import { AreaSearchInput } from "@/components/area-search-input";

import { getServerUser } from "@/lib/auth-helper";

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const user = await getServerUser();
  
  const filters = {
    gender: typeof params.gender === "string" ? params.gender : undefined,
    budget_max: typeof params.budget_max === "string" ? Number(params.budget_max) : undefined,
    area: typeof params.area === "string" ? params.area : undefined,
    ac: params.ac === "true",
    exclude_user_id: user?.id
  };

  let listings: any[] = [];
  let hasError = false;

  try {
    listings = await ListingService.getAll(filters);
  } catch (error) {
    console.error("Error fetching listings:", error);
    hasError = true;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Browse Listings</h1>
            <p className="text-slate-500 font-medium">Find your next home or flatmate at Nirma University</p>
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

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Filters (Desktop) */}
          <aside className="hidden lg:block space-y-8 h-fit sticky top-24">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <FilterContent />
            </div>
          </aside>

          {/* Listing Grid */}
          <div className="lg:col-span-3">
            {hasError ? (
              <div className="bg-white rounded-3xl border border-red-100 py-24 text-center px-6">
                <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <X className="h-10 w-10 text-red-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Connection Error</h3>
                <p className="text-slate-500 max-w-xs mx-auto mb-4 font-medium">
                  We couldn't connect to the database. 
                </p>
                <div className="bg-slate-50 p-4 rounded-2xl max-w-md mx-auto text-left mb-8">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Troubleshooting Tips:</p>
                  <ul className="text-sm text-slate-600 space-y-1 font-medium list-disc pl-4">
                    <li>Check if your local PostgreSQL server is running</li>
                    <li>Verify DATABASE_URL in .env.local</li>
                    <li>Make sure the port 5432 is accessible</li>
                  </ul>
                </div>
              </div>
            ) : listings.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {listings.map((listing: any) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-dashed border-slate-200 py-24 text-center">
                <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Search className="h-10 w-10 text-slate-300" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">No listings found</h3>
                <p className="text-slate-500 max-w-xs mx-auto mb-8 font-medium">
                  We couldn't find any listings matching your current filters. Try adjusting them!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
