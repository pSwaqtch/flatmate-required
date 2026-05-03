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
  const [searchQuery, setSearchQuery] = useState("");

  const fetchListings = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (filters.type) queryParams.append("type", filters.type);
      if (filters.gender) queryParams.append("gender", filters.gender);
      if (filters.budget_max) queryParams.append("budget_max", filters.budget_max);
      if (filters.area) queryParams.append("area", filters.area);
      if (filters.ac) queryParams.append("ac", "true");

      const response = await fetch(`/api/listings?${queryParams.toString()}`);
      const data = await response.json();
      setListings(data);
    } catch (error) {
      console.error("Error fetching listings:", error);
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
            <Button variant="outline" className="h-11 rounded-xl md:hidden">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Filters */}
          <aside className="hidden lg:block space-y-8 h-fit sticky top-24">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                  Filters
                </h2>
                <Button variant="ghost" size="sm" onClick={clearFilters} className="h-auto p-0 text-xs text-blue-600 hover:text-blue-700">
                  Clear All
                </Button>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-sm font-bold text-slate-700">Listing Type</Label>
                  <div className="flex flex-col gap-2">
                    {["has_flat", "looking_for_flat", "broker_lead"].map((type) => (
                      <div key={type} className="flex items-center space-x-2">
                        <Checkbox 
                          id={type} 
                          checked={filters.type === type}
                          onCheckedChange={() => setFilters({...filters, type: filters.type === type ? "" : type})}
                        />
                        <Label htmlFor={type} className="text-sm font-medium text-slate-600 capitalize cursor-pointer">
                          {type.replace(/_/g, " ")}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-bold text-slate-700">Gender Preference</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {["male", "female", "any"].map((g) => (
                      <Button 
                        key={g}
                        variant={filters.gender === g ? "default" : "outline"}
                        size="sm"
                        onClick={() => setFilters({...filters, gender: filters.gender === g ? "" : g})}
                        className={`capitalize h-9 rounded-lg ${filters.gender === g ? "bg-blue-600 hover:bg-blue-700" : "border-slate-200"}`}
                      >
                        {g}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-bold text-slate-700">Max Budget (₹)</Label>
                  <Input 
                    type="number" 
                    placeholder="e.g. 10000"
                    value={filters.budget_max}
                    onChange={(e) => setFilters({...filters, budget_max: e.target.value})}
                    className="rounded-xl border-slate-200"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox 
                    id="ac" 
                    checked={filters.ac}
                    onCheckedChange={(checked) => setFilters({...filters, ac: checked === true})}
                  />
                  <Label htmlFor="ac" className="text-sm font-bold text-slate-700 cursor-pointer flex items-center gap-2">
                    AC Included
                    <Badge variant="secondary" className="bg-blue-50 text-blue-600 text-[10px] py-0 px-1.5 h-4 border-none">POPULAR</Badge>
                  </Label>
                </div>
              </div>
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
