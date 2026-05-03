"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export function AreaSearchInput() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [area, setArea] = useState(searchParams.get("area") || "");

  useEffect(() => {
    setArea(searchParams.get("area") || "");
  }, [searchParams]);

  useEffect(() => {
    const handler = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (area) params.set("area", area);
      else params.delete("area");
      
      // Only push if changed to avoid loop
      if (params.get("area") !== searchParams.get("area")) {
        router.push(`/listings?${params.toString()}`);
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [area, router, searchParams]);

  return (
    <div className="relative w-full md:w-80">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
      <Input 
        placeholder="Search areas, landmarks..." 
        className="pl-10 h-11 rounded-xl bg-white border-slate-200"
        value={area}
        onChange={(e) => setArea(e.target.value)}
      />
    </div>
  );
}
