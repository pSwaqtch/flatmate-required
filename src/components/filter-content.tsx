"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { SlidersHorizontal } from "lucide-react";

export function FilterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState({
    gender: searchParams.get("gender") || "",
    budget_max: searchParams.get("budget_max") || "",
    ac: searchParams.get("ac") === "true"
  });

  // Keep local state synced with URL if it changes externally
  useEffect(() => {
    setFilters({
      gender: searchParams.get("gender") || "",
      budget_max: searchParams.get("budget_max") || "",
      ac: searchParams.get("ac") === "true"
    });
  }, [searchParams]);

  // Debounced update to URL
  useEffect(() => {
    const handler = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      
      if (filters.gender) params.set("gender", filters.gender);
      else params.delete("gender");

      if (filters.budget_max) params.set("budget_max", filters.budget_max);
      else params.delete("budget_max");

      if (filters.ac) params.set("ac", "true");
      else params.delete("ac");

      router.push(`/listings?${params.toString()}`);
    }, 300);

    return () => clearTimeout(handler);
  }, [filters, router, searchParams]);

  const clearFilters = () => {
    setFilters({ gender: "", budget_max: "", ac: false });
    const params = new URLSearchParams(searchParams.toString());
    params.delete("gender");
    params.delete("budget_max");
    params.delete("ac");
    router.push(`/listings?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-2">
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
          <Label className="text-sm font-bold text-slate-700">Gender Preference</Label>
          <div className="grid grid-cols-3 gap-2">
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
  );
}
