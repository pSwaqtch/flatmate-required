"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BrowseFilters } from "@/components/browse-filters";
import { cn } from "@/lib/utils";

export function BrowseMobileFilters({ className }: { className?: string } = {}) {
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);

  const active = useMemo(
    () =>
      Boolean(
        searchParams.get("q") ||
          searchParams.get("area") ||
          searchParams.get("gender") ||
          searchParams.get("budget_max") ||
          searchParams.get("ac") === "true" ||
          searchParams.get("veg") === "true" ||
          searchParams.get("room_type")
      ),
    [searchParams]
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              "h-10 min-w-[6.25rem] justify-center rounded-full border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm shadow-slate-200/60 transition-colors hover:border-slate-300 hover:bg-slate-50",
              active && "border-slate-950 text-slate-950",
              className
            )}
          />
        }
      >
        <Filter className="h-4 w-4" />
        {active ? "Filters on" : "Filters"}
      </SheetTrigger>

      <SheetContent side="bottom" className="rounded-t-[28px] border-slate-200 bg-white p-0">
        <SheetHeader className="border-b border-slate-200 px-4 py-4">
          <SheetTitle className="text-left text-base font-semibold text-slate-950">Filters</SheetTitle>
        </SheetHeader>

        <div className="max-h-[78vh] overflow-y-auto p-4">
          <BrowseFilters onApply={() => setOpen(false)} showSort={false} showReset={false} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
