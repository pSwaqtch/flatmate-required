"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteNav } from "@/components/site-nav";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = pathname === "/auth" || pathname === "/login" || pathname === "/signup";

  return (
    <div className="flex min-h-screen flex-col">
      {!isAuthRoute && <SiteNav />}
      <main className={`flex-1 ${isAuthRoute ? "" : "pb-24 lg:pb-0"}`}>
        {children}
      </main>
    </div>
  );
}
