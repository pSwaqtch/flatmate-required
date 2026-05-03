"use client";

import React, { useState, useEffect, use } from "react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FormattedDate } from "@/components/formatted-date";
import { 
  MapPin, IndianRupee, Calendar, Wind, Users, 
  ShieldCheck, Phone, MessageSquare, Share2, 
  Heart, ArrowLeft, Building2, CheckCircle2, X, Bookmark,
  ChevronLeft, ChevronRight
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LocationMap } from "@/components/location-map";
export default function ListingClientPage({ initialListing, listingId }: { initialListing: any, listingId: string }) {
  const { user } = useAuth();
  const [listing, setListing] = useState<any>(initialListing);
  const [isBookmarked, setIsBookmarked] = useState(initialListing.is_bookmarked || false);
  const [bookmarking, setBookmarking] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const router = useRouter();

  useEffect(() => {
    // Only fetch authenticated details if user is logged in
    if (!user) return;

    const fetchAuthDetails = async () => {
      try {
        const idToken = await user.getIdToken();
        const headers: any = { "Authorization": `Bearer ${idToken}` };
        
        const response = await fetch(`/api/listings/${listingId}`, { headers });
        if (response.ok) {
          const data = await response.json();
          // Update listing with auth-specific data like poster_phone and is_bookmarked
          setListing(data);
          setIsBookmarked(data.is_bookmarked || false);
        }
      } catch (error) {
        console.error("Error fetching auth detail:", error);
      }
    };

    fetchAuthDetails();
  }, [listingId, user]);

  if (!listing) {
    return (
      <div className="text-center py-24 space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">Listing not found</h2>
        <p className="text-slate-500">The listing you are looking for may have been removed or is no longer active.</p>
        <Button onClick={() => router.push("/listings")} variant="outline" className="rounded-xl">
          Back to Listings
        </Button>
      </div>
    );
  }

  const posterPhone = listing.poster_phone || listing.broker_phone_visible;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: listing.title,
          text: `Check out this listing on FlatMate: ${listing.title}`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert("Link copied to clipboard!");
      }
    } catch (error) {
      console.error("Error sharing", error);
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    setBookmarking(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({ listingId: listing.id })
      });
      if (res.ok) {
        const data = await res.json();
        setIsBookmarked(data.isBookmarked);
      } else {
        alert("Failed to bookmark listing");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setBookmarking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header / Nav */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()} className="gap-2 text-slate-600">
            <ArrowLeft className="h-4 w-4" /> Back to Search
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleShare} className="text-slate-600 rounded-full">
              <Share2 className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleBookmark} disabled={bookmarking} className="text-slate-600 rounded-full">
              <Bookmark className={`h-5 w-5 transition-colors ${isBookmarked ? "fill-blue-600 text-blue-600" : ""}`} />
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-10">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Photo Gallery */}
            {(() => {
              const photos: string[] = listing.photos?.length
                ? listing.photos
                : ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop"];
              return (
                <div className="space-y-3">
                  {/* Main image */}
                  <div className="relative h-[400px] md:h-[480px] w-full bg-slate-200 rounded-[32px] overflow-hidden shadow-xl">
                    <Image
                      src={photos[activePhoto]}
                      alt={listing.title}
                      fill
                      className="object-cover transition-all duration-300"
                    />
                    {/* Prev / Next arrows */}
                    {photos.length > 1 && (
                      <>
                        <button
                          onClick={() => setActivePhoto((p) => (p - 1 + photos.length) % photos.length)}
                          className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white backdrop-blur-sm rounded-full p-2 shadow-lg transition-all"
                        >
                          <ChevronLeft className="h-5 w-5 text-slate-700" />
                        </button>
                        <button
                          onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white backdrop-blur-sm rounded-full p-2 shadow-lg transition-all"
                        >
                          <ChevronRight className="h-5 w-5 text-slate-700" />
                        </button>
                      </>
                    )}
                    <div className="absolute bottom-4 left-4">
                      <span className="bg-black/50 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full">
                        {activePhoto + 1} / {photos.length}
                      </span>
                    </div>
                  </div>
                  {/* Thumbnail strip */}
                  {photos.length > 1 && (
                    <div className="flex gap-3 overflow-x-auto pb-1">
                      {photos.map((url, i) => (
                        <button
                          key={i}
                          onClick={() => setActivePhoto(i)}
                          className={`relative h-16 w-24 shrink-0 rounded-xl overflow-hidden border-2 transition-all ${
                            i === activePhoto ? "border-blue-500 shadow-md" : "border-transparent opacity-60 hover:opacity-100"
                          }`}
                        >
                          <Image src={url} alt={`Photo ${i + 1}`} fill className="object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Title & Stats */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge className="bg-blue-600 text-white border-none px-3 py-1 uppercase tracking-wider text-[10px] font-bold">
                  {listing.type.replace(/_/g, " ")}
                </Badge>
                <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-none px-3 py-1 uppercase tracking-wider text-[10px] font-bold">
                  {listing.gender_preference} Preferred
                </Badge>
              </div>
              
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-6 leading-tight">
                {listing.title}
              </h1>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="space-y-1">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Monthly Rent</p>
                  <p className="text-xl font-bold text-slate-900">₹{listing.rent_share_per_person || listing.total_rent}</p>
                </div>
                <div className="space-y-1 border-l border-slate-200 pl-6">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Deposit</p>
                  <p className="text-xl font-bold text-slate-900">₹{listing.deposit || "N/A"}</p>
                </div>
                <div className="space-y-1 border-l border-slate-200 pl-6">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Room Type</p>
                  <p className="text-xl font-bold text-slate-900 capitalize">{listing.room_type || "N/A"}</p>
                </div>
                <div className="space-y-1 border-l border-slate-200 pl-6">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Move-in Date</p>
                  <p className="text-xl font-bold text-slate-900">
                    <FormattedDate date={listing.move_in_date} />
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                Property Description
              </h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap font-medium">
                {listing.description || "No description provided."}
              </p>
              
              {listing.location_area && (
                <div className="mt-8 pt-8 border-t border-slate-100">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="bg-blue-50 p-2 rounded-xl">
                      <MapPin className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">Location</h3>
                      <p className="text-slate-500 font-medium">
                        {listing.location_area}{listing.location_landmark ? `, ${listing.location_landmark}` : ""}
                      </p>
                      {listing.distance_from_campus_km && (
                        <p className="text-blue-600 text-sm font-bold mt-1">
                          {listing.distance_from_campus_km} km from Nirma Campus
                        </p>
                      )}
                    </div>
                  </div>

                  {listing.location_link && (
                    <LocationMap
                      locationLink={listing.location_link}
                      locationArea={listing.location_area}
                      locationLandmark={listing.location_landmark}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Amenities */}
            <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Wind className="h-5 w-5 text-blue-600" />
                Amenities & Facilities
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {listing.has_ac && (
                  <div className="flex items-center gap-2 text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-green-500" /> Air Conditioning
                  </div>
                )}
                {listing.veg_only && (
                  <div className="flex items-center gap-2 text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-green-500" /> Veg Only
                  </div>
                )}
                {listing.smoking_allowed ? (
                   <div className="flex items-center gap-2 text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium">
                   <CheckCircle2 className="h-4 w-4 text-green-500" /> Smoking Allowed
                 </div>
                ) : (
                  <div className="flex items-center gap-2 text-slate-400 bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium">
                  <X className="h-4 w-4 text-slate-300" /> No Smoking
                </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Actions */}
          <aside className="space-y-6">
            {/* Contact Card */}
            <Card className="rounded-[32px] border-none shadow-2xl overflow-hidden sticky top-24">
              <CardContent className="p-8">
                <div className="flex items-center gap-4 mb-8">
                  <div className="h-16 w-16 rounded-2xl bg-blue-100 overflow-hidden relative shadow-inner border-2 border-white">
                    {listing.poster_avatar ? (
                      <Image src={listing.poster_avatar} alt={listing.poster_name} fill className="object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xl font-bold text-blue-600">
                        {listing.poster_name?.charAt(0) || "U"}
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                      {listing.poster_name}
                      <ShieldCheck className="h-5 w-5 text-blue-500" />
                    </h3>
                    <p className="text-slate-400 text-sm font-medium uppercase tracking-widest">Nirma Student</p>
                  </div>
                </div>

                {user ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 text-center">
                      <p className="text-xs text-blue-600 font-bold uppercase tracking-widest mb-1">Contact Number</p>
                      <p className="text-2xl font-black text-blue-900">{posterPhone || "Not provided"}</p>
                    </div>
                    
                    <a href={`tel:${posterPhone}`} className="block">
                      <Button className="w-full h-14 bg-blue-600 hover:bg-blue-700 rounded-2xl shadow-xl shadow-blue-200 transition-all hover:scale-[1.02] gap-3 text-lg font-bold">
                        <Phone className="h-5 w-5" /> Call Now
                      </Button>
                    </a>
                    <a href={`https://wa.me/${posterPhone?.replace(/\D/g, "")}`} target="_blank" className="block">
                      <Button variant="outline" className="w-full h-14 border-slate-200 hover:bg-slate-50 rounded-2xl transition-all gap-3 text-lg font-bold text-slate-700">
                        <MessageSquare className="h-5 w-5 text-green-500" /> WhatsApp
                      </Button>
                    </a>
                  </div>
                ) : (
                  <div className="space-y-6 text-center">
                    <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <ShieldCheck className="h-10 w-10 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-600 font-bold mb-4 leading-relaxed">
                        Login with your Nirma ID to view contact details
                      </p>
                      <Link href="/login">
                        <Button className="w-full bg-slate-900 hover:bg-black rounded-xl font-bold">
                          Login to View Contact
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}

                <div className="mt-8 pt-8 border-t border-slate-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 font-medium">Views</span>
                    <span className="text-slate-900 font-bold">{listing.views_count}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="text-slate-400 font-medium">Posted</span>
                    <span className="text-slate-900 font-bold">{new Date(listing.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Safety Tip */}
            <div className="p-6 bg-amber-50 rounded-[24px] border border-amber-100 flex items-start gap-4 shadow-sm">
              <ShieldCheck className="h-6 w-6 text-amber-600 mt-1 shrink-0" />
              <div>
                <h4 className="font-bold text-amber-900 mb-1">Safety First</h4>
                <p className="text-amber-800/70 text-sm font-medium leading-relaxed">
                  Never pay deposits before visiting the flat in person. This platform is exclusive to Nirma students for your safety.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
