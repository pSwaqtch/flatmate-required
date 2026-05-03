"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { SlidersHorizontal } from "lucide-react";

interface FilterProps {
  filters: any;
  setFilters: (f: any) => void;
  clearFilters: () => void;
}

export function FilterContent({ filters, setFilters, clearFilters }: FilterProps) {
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
