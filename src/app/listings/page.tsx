"use client";

import React, { useState, useEffect } from "react";
import { ListingCard } from "@/components/listing-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Filter, SlidersHorizontal, X } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FilterContent } from "@/components/filter-content";

export default function ListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: "",
    gender: "",
    budget_max: "",
    area: "",
    ac: false
  });

  const [hasError, setHasError] = useState(false);

  const fetchListings = async () => {
    setLoading(true);
    setHasError(false);
    try {
      const queryParams = new URLSearchParams();
      if (filters.type) queryParams.append("type", filters.type);
      if (filters.gender) queryParams.append("gender", filters.gender);
      if (filters.budget_max) queryParams.append("budget_max", filters.budget_max);
      if (filters.area) queryParams.append("area", filters.area);
      if (filters.ac) queryParams.append("ac", "true");

      const response = await fetch(`/api/listings?${queryParams.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setListings(data);
    } catch (error) {
      console.error("Error fetching listings:", error);
      setHasError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [filters]);

  const clearFilters = () => {
    setFilters({
      type: "",
      gender: "",
      budget_max: "",
      area: "",
      ac: false
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Browse Listings</h1>
            <p className="text-slate-500 font-medium">Find your next home or flatmate at Nirma University</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Search areas, landmarks..." 
                className="pl-10 h-11 rounded-xl bg-white border-slate-200"
                value={filters.area}
                onChange={(e) => setFilters({...filters, area: e.target.value})}
              />
            </div>
            
            <Sheet>
              <SheetTrigger render={
                <Button variant="outline" className="h-11 rounded-xl lg:hidden flex gap-2" />
              }>
                <Filter className="h-4 w-4" />
                Filters
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[80vh] rounded-t-[32px] border-none">
                <SheetHeader className="mb-6">
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <FilterContent 
                  filters={filters} 
                  setFilters={setFilters} 
                  clearFilters={clearFilters} 
                />
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Filters (Desktop) */}
          <aside className="hidden lg:block space-y-8 h-fit sticky top-24">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <FilterContent 
                filters={filters} 
                setFilters={setFilters} 
                clearFilters={clearFilters} 
              />
            </div>
          </aside>

          {/* Listing Grid */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="grid md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-4">
                    <Skeleton className="h-48 w-full rounded-2xl" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <div className="flex gap-2">
                      <Skeleton className="h-10 w-20 rounded-xl" />
                      <Skeleton className="h-10 w-20 rounded-xl" />
                    </div>
                  </div>
                ))}
              </div>
            ) : hasError ? (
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
                <Button onClick={fetchListings} className="rounded-xl bg-blue-600">
                  Try Again
                </Button>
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
                <Button onClick={clearFilters} variant="outline" className="rounded-xl border-slate-200">
                  Reset Filters
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
