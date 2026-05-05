"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { BrowseModeSwitch } from "@/components/browse-mode-switch";
import { BrowseMobileFilters } from "@/components/browse-mobile-filters";
import { BrowseMobileReset } from "@/components/browse-mobile-reset";
import { BrowseMobileSort } from "@/components/browse-mobile-sort";

export function BrowseMobileControls() {
  const searchParams = useSearchParams();

  const hasReset = useMemo(
    () =>
      Boolean(
        searchParams.get("q") ||
          searchParams.get("area") ||
          searchParams.get("gender") ||
          searchParams.get("budget_max") ||
          searchParams.get("ac") === "true" ||
          searchParams.get("veg") === "true" ||
          searchParams.get("room_type") ||
          searchParams.get("sort")
      ),
    [searchParams]
  );

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 lg:hidden">
      <div className="shrink-0">
        <BrowseModeSwitch />
      </div>

      <div className={hasReset ? "flex basis-full justify-end gap-2" : "ml-auto flex items-center gap-2"}>
        <BrowseMobileSort />
        <BrowseMobileFilters />
        <BrowseMobileReset />
      </div>
    </div>
  );
}
