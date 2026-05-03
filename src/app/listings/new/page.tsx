"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProtectedRoute } from "@/components/protected-route";

export default function AddListingPage() {
  return (
    <ProtectedRoute>
      <div className="min-h-[calc(100vh-4rem)] bg-background flex flex-col items-center justify-center px-4 py-16">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-foreground tracking-tight">What are you posting?</h1>
            <p className="text-muted-foreground mt-2 text-sm">Choose what describes your situation best.</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* I have a flat */}
            <Link href="/listings/new/flat" className="group">
              <div className="h-full bg-[#EEF2F8] hover:bg-[#E3EAF5] border border-[#D0DAEA] rounded-xl p-7 flex flex-col justify-between transition-colors cursor-pointer min-h-[220px]">
                <div>
                  <p className="text-xs font-semibold text-primary/70 uppercase tracking-widest mb-2">I have a flat</p>
                  <h2 className="text-2xl font-bold text-foreground leading-tight">
                    Need a<br />roommate
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2">Post your flat listing — students find you.</p>
                </div>
                <div className="flex items-center gap-1.5 text-primary text-sm font-semibold mt-6 group-hover:gap-2.5 transition-all">
                  Post flat listing <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </Link>

            {/* I'm looking for a flat */}
            <Link href="/dashboard?tab=flatmate" className="group">
              <div className="h-full bg-[#F5F0E8] hover:bg-[#EDE8DE] border border-[#DDD8CE] rounded-xl p-7 flex flex-col justify-between transition-colors cursor-pointer min-h-[220px]">
                <div>
                  <p className="text-xs font-semibold text-amber-700/70 uppercase tracking-widest mb-2">I need a flat</p>
                  <h2 className="text-2xl font-bold text-foreground leading-tight">
                    Looking for<br />a room
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2">Set up your seeker profile — flat owners find you.</p>
                </div>
                <div className="flex items-center gap-1.5 text-amber-700 text-sm font-semibold mt-6 group-hover:gap-2.5 transition-all">
                  Set up profile <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
