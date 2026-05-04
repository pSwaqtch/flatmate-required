"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Search, LayoutDashboard, ShieldCheck, Lock, GraduationCap } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { ListingsMap } from "@/components/listings-map";

const PREVIEW_LISTINGS = [
  {
    id: "preview-1",
    type: "has_flat",
    title: "Spacious 2BHK near Nirma Gate",
    location_area: "Chandkheda, Ahmedabad",
    total_rent: 14000,
    rent_share_per_person: 7000,
    gender_preference: "male" as const,
    move_in_date: "2026-06-01",
    amenities: ["ac", "wifi"],
    highlights: [],
    poster_name: "Rohan Mehta",
    poster_avatar: "",
    created_at: new Date().toISOString(),
    photos: [],
    is_active: true,
  },
  {
    id: "preview-2",
    type: "has_flat",
    title: "Girls PG with AC — SG Highway",
    location_area: "Gota, Ahmedabad",
    total_rent: 9000,
    rent_share_per_person: 9000,
    gender_preference: "female" as const,
    move_in_date: "2026-05-15",
    amenities: ["ac", "fridge"],
    highlights: ["Girls only building"],
    poster_name: "Priya Shah",
    poster_avatar: "",
    created_at: new Date().toISOString(),
    photos: [],
    is_active: true,
  },
  {
    id: "preview-3",
    type: "has_flat",
    title: "Shared flat — 3 mins from campus",
    location_area: "Gota, Ahmedabad",
    total_rent: 16000,
    rent_share_per_person: 5500,
    gender_preference: "any" as const,
    move_in_date: "2026-06-10",
    amenities: ["wifi", "kitchen"],
    highlights: ["Close to Nirma"],
    poster_name: "Arjun Patel",
    poster_avatar: "",
    created_at: new Date().toISOString(),
    photos: [],
    is_active: true,
  },
];

const TRUST_ITEMS = [
  { icon: GraduationCap, label: "Nirma students only" },
  { icon: ShieldCheck, label: "Phone-verified posters" },
  { icon: Lock, label: "Secure & free" },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 space-y-16">

        {/* Hero */}
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left — headline + CTAs */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold px-3 py-1.5 rounded-full">
              <GraduationCap className="h-3.5 w-3.5" />
              Exclusively for Nirma University
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl lg:text-5xl font-bold text-foreground leading-tight tracking-tight">
                Find your next flat.<br />
                Find your next<br />
                <span className="text-primary">flatmate.</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-md">
                The only housing platform built for Nirma students — browse verified listings, connect directly, move in faster.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/listings">
                <Button className="h-12 px-7 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold shadow-sm text-base gap-2 w-full sm:w-auto">
                  <Search className="h-4 w-4" />
                  Browse Listings
                </Button>
              </Link>
              {user ? (
                <Link href="/dashboard">
                  <Button variant="outline" className="h-12 px-7 rounded-xl font-semibold border-border text-foreground hover:bg-muted text-base gap-2 w-full sm:w-auto">
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button variant="outline" className="h-12 px-7 rounded-xl font-semibold border-border text-foreground hover:bg-muted text-base w-full sm:w-auto">
                    Student Login
                  </Button>
                </Link>
              )}
            </div>

            <div className="flex items-center gap-6 pt-2">
              {TRUST_ITEMS.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-1.5 text-muted-foreground text-xs font-medium">
                  <Icon className="h-4 w-4 text-primary/70" />
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Right — listing card previews */}
          <div className="hidden lg:flex items-center justify-center relative h-[480px]">
            <div className="absolute left-0 top-8 w-[280px] scale-95 opacity-90 rotate-[-2deg] shadow-lg rounded-xl overflow-hidden pointer-events-none">
              <ListingCard listing={PREVIEW_LISTINGS[0]} />
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[290px] z-10 shadow-xl rounded-xl overflow-hidden pointer-events-none">
              <ListingCard listing={PREVIEW_LISTINGS[1]} />
            </div>
            <div className="absolute right-0 top-8 w-[280px] scale-95 opacity-90 rotate-[2deg] shadow-lg rounded-xl overflow-hidden pointer-events-none">
              <ListingCard listing={PREVIEW_LISTINGS[2]} />
            </div>
          </div>
        </div>

        {/* Map section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-foreground">Listings near Nirma</h2>
              <p className="text-sm text-muted-foreground mt-0.5">See where flats are available around campus</p>
            </div>
            <Link href="/listings" className="text-sm font-semibold text-primary hover:underline">
              View all →
            </Link>
          </div>
          <ListingsMap />
        </div>

      </div>
    </div>
  );
}
