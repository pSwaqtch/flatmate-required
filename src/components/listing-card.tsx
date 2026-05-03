"use client";

import React from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Users, IndianRupee, Calendar, Wind, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormattedDate } from "@/components/formatted-date";

interface Listing {
  id: string;
  type: "has_flat" | "looking_for_flat" | "broker_lead";
  title: string;
  location_area: string;
  total_rent: number;
  rent_share_per_person: number;
  gender_preference: "male" | "female" | "any";
  move_in_date: string;
  has_ac: boolean;
  poster_name: string;
  poster_avatar: string;
  created_at: string;
  photos: string[];
}

export function ListingCard({ listing }: { listing: Listing }) {
  const isLooking = listing.type === "looking_for_flat";

  return (
    <Card className="group overflow-hidden border-slate-200 hover:shadow-xl transition-all duration-300 rounded-2xl bg-white flex flex-col h-full">
      <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
        <Image
          src={listing.photos?.[0] || `https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop`}
          alt={listing.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          <Badge className={`${isLooking ? "bg-purple-600" : "bg-blue-600"} text-white border-none shadow-md`}>
            {isLooking ? "Looking for Flat" : "Has Flat"}
          </Badge>
          {listing.has_ac && (
            <Badge variant="secondary" className="bg-white/90 backdrop-blur-sm text-blue-700 border-none shadow-sm gap-1">
              <Wind className="h-3 w-3" /> AC
            </Badge>
          )}
        </div>
      </div>

      <CardHeader className="p-5 pb-2">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-bold text-lg text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
            {listing.title}
          </h3>
          <Badge variant="outline" className="capitalize text-[10px] font-bold tracking-wider px-2 py-0 h-5 border-slate-200">
            {listing.gender_preference} Only
          </Badge>
        </div>
        <div className="flex items-center gap-1.5 text-slate-500 text-sm">
          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className="line-clamp-1">{listing.location_area}</span>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-2 flex-1">
        <div className="flex flex-wrap gap-4 mt-2">
          <div className="flex items-center gap-2">
            <div className="bg-green-50 p-1.5 rounded-lg">
              <IndianRupee className="h-4 w-4 text-green-600" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Rent/Person</p>
              <p className="font-bold text-slate-900">₹{listing.rent_share_per_person || listing.total_rent}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-blue-50 p-1.5 rounded-lg">
              <Calendar className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Available From</p>
              <p className="font-bold text-slate-900">
                <FormattedDate date={listing.move_in_date} options={{ month: "short", year: "2-digit" }} />
              </p>
            </div>
          </div>
        </div>
      </CardContent>

      <CardFooter className="p-5 pt-0 mt-auto border-t border-slate-50">
        <div className="flex items-center justify-between w-full pt-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-slate-200 overflow-hidden relative border border-white shadow-sm">
              {listing.poster_avatar ? (
                <Image src={listing.poster_avatar} alt={listing.poster_name} fill className="object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-blue-100 text-blue-600 text-xs font-bold">
                  {listing.poster_name.charAt(0)}
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                {listing.poster_name}
                <ShieldCheck className="h-3 w-3 text-blue-500" />
              </span>
              <span className="text-[10px] text-slate-400">
                <FormattedDate date={listing.created_at} />
              </span>
            </div>
          </div>
          
          <Link href={`/listings/${listing.id}`}>
            <Button size="sm" className="bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs h-8 px-4 transition-all">
              View Details
            </Button>
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
