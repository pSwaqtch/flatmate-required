"use client";

import type { ReactNode } from "react";
import { SiteNav } from "@/components/site-nav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="flex-1 pb-24 lg:pb-0">
        {children}
      </main>
    </div>
  );
}
