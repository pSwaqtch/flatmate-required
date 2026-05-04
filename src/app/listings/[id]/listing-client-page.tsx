"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { FormattedDate } from "@/components/formatted-date";
import {
  MapPin, ShieldCheck, Phone, MessageSquare,
  Share2, Bookmark, ArrowLeft, ChevronLeft, ChevronRight,
  Eye, Mail
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LocationMap } from "@/components/location-map";
import { toast } from "sonner";

const FALLBACK = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop";

const GENDER_LABEL: Record<string, string> = { male: "Boys only", female: "Girls only", any: "Co-ed" };

const AMENITY_EMOJI: Record<string, string> = {
  wifi: "📶", ac: "❄️", fridge: "🧊", tv: "📺", washing: "🫧",
  kitchen: "🍳", power_backup: "🔋", parking: "🅿️", cook: "👨‍🍳",
  geyser: "🚿", gym: "🏋️", cctv: "📷",
};
const AMENITY_LABEL: Record<string, string> = {
  wifi: "WiFi", ac: "AC", fridge: "Fridge", tv: "TV", washing: "Washing Machine",
  kitchen: "Kitchen", power_backup: "Power Backup", parking: "Parking", cook: "Cook",
  geyser: "Geyser", gym: "Gym", cctv: "CCTV",
};

export default function ListingClientPage({ initialListing, listingId }: { initialListing: any; listingId: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const [listing, setListing] = useState<any>(initialListing);
  const [isBookmarked, setIsBookmarked] = useState(initialListing.is_bookmarked || false);
  const [bookmarking, setBookmarking] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [contact, setContact] = useState<{ email: string | null; phone: string | null } | null>(null);
  const [contactVisible, setContactVisible] = useState(false);
  const [loadingContact, setLoadingContact] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch(`/api/listings/${listingId}`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          setListing(data);
          setIsBookmarked(data.is_bookmarked || false);
        }
      } catch {}
    })();
  }, [listingId, user]);

  if (!listing) {
    return (
      <div className="text-center py-24 space-y-3">
        <h2 className="text-xl font-semibold text-foreground">Listing not found</h2>
        <p className="text-muted-foreground text-sm">This listing may have been removed.</p>
        <Button onClick={() => router.push("/listings")} variant="outline" className="rounded-xl mt-2">
          Back to listings
        </Button>
      </div>
    );
  }

  const photos: string[] = listing.photos?.length ? listing.photos : [FALLBACK];
  const posterPhone = listing.poster_phone || listing.broker_phone_visible;
  const whatsappNumber = posterPhone?.replace(/\D/g, "");

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Link copied to clipboard");
      }
    } catch {}
  };

  const handleBookmark = async () => {
    if (!user) { router.push("/login"); return; }
    setBookmarking(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ listingId: listing.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsBookmarked(data.isBookmarked);
        toast.success(data.isBookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
      }
    } catch {
      toast.error("Failed to update bookmark");
    } finally {
      setBookmarking(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Slim sticky back bar */}
      <div className="bg-white/90 backdrop-blur-md border-b border-border sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <div className="flex items-center gap-1">
            <button onClick={handleShare} className="p-2 rounded-xl hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
              <Share2 className="h-4 w-4" />
            </button>
            <button onClick={handleBookmark} disabled={bookmarking} className="p-2 rounded-xl hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
              <Bookmark className={`h-4 w-4 transition-colors ${isBookmarked ? "fill-primary text-primary" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div className="grid lg:grid-cols-[1fr_320px] gap-10">

          {/* ── Left column ── */}
          <div className="space-y-6">

            {/* Photo gallery */}
            <div className="space-y-2">
              <div className="relative h-[340px] md:h-[440px] w-full bg-muted rounded-xl overflow-hidden">
                <Image
                  src={photos[activePhoto]}
                  alt={listing.title}
                  fill
                  className="object-cover transition-opacity duration-200"
                  priority
                />
                {photos.length > 1 && (
                  <>
                    <button
                      onClick={() => setActivePhoto((p) => (p - 1 + photos.length) % photos.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-1.5 shadow-md transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4 text-foreground" />
                    </button>
                    <button
                      onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-1.5 shadow-md transition-colors"
                    >
                      <ChevronRight className="h-4 w-4 text-foreground" />
                    </button>
                    <span className="absolute bottom-3 right-3 bg-black/50 text-white text-xs font-medium px-2 py-1 rounded-full">
                      {activePhoto + 1}/{photos.length}
                    </span>
                  </>
                )}
              </div>
              {photos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-0.5">
                  {photos.map((url, i) => (
                    <button
                      key={i}
                      onClick={() => setActivePhoto(i)}
                      className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                        i === activePhoto ? "border-primary" : "border-transparent opacity-50 hover:opacity-80"
                      }`}
                    >
                      <Image src={url} alt="" fill className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title + meta */}
            <div>
              {/* Chips row */}
              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span className="text-xs font-semibold bg-primary/10 text-primary px-2.5 py-1 rounded-full capitalize">
                  {listing.type?.replace(/_/g, " ")}
                </span>
                <span className="text-xs font-semibold bg-muted text-muted-foreground px-2.5 py-1 rounded-full">
                  {GENDER_LABEL[listing.gender_preference] ?? listing.gender_preference}
                </span>
                {listing.amenities?.includes("ac") && (
                  <span className="text-xs font-semibold bg-muted text-muted-foreground px-2.5 py-1 rounded-full">❄️ AC</span>
                )}
                {listing.highlights?.includes("Veg only") && (
                  <span className="text-xs font-semibold bg-green-50 text-green-700 px-2.5 py-1 rounded-full">🥦 Veg only</span>
                )}
              </div>

              <h1 className="text-2xl font-bold text-foreground leading-snug mb-3">
                {listing.title}
              </h1>

              {/* Key facts — inline, not a grid of stat boxes */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="text-foreground font-semibold text-base">
                  ₹{(listing.rent_share_per_person || listing.total_rent)?.toLocaleString()}
                  <span className="text-muted-foreground font-normal text-sm">/mo per person</span>
                </span>
                {listing.deposit && (
                  <>
                    <span className="text-border">·</span>
                    <span>₹{Number(listing.deposit).toLocaleString()} deposit</span>
                  </>
                )}
                {listing.room_type && (
                  <>
                    <span className="text-border">·</span>
                    <span className="capitalize">{listing.room_type} room</span>
                  </>
                )}
                {listing.move_in_date && (
                  <>
                    <span className="text-border">·</span>
                    <span>Available <FormattedDate date={listing.move_in_date} options={{ month: "short", day: "numeric" }} /></span>
                  </>
                )}
              </div>

              {/* Location */}
              {listing.location_area && (
                <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {listing.location_area}
                    {listing.location_landmark ? ` · ${listing.location_landmark}` : ""}
                  </span>
                </div>
              )}
            </div>

            {/* Divider */}
            <hr className="border-border" />

            {/* Description */}
            {listing.description && (
              <div>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">About this flat</h2>
                <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">
                  {listing.description}
                </p>
              </div>
            )}

            {/* Amenities */}
            {listing.amenities?.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">Amenities</h2>
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-3">
                  {listing.amenities.map((key: string) => (
                    <div key={key} className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-muted/50 border border-border text-center">
                      <span className="text-2xl leading-none">{AMENITY_EMOJI[key] ?? "✨"}</span>
                      <span className="text-[11px] font-medium text-muted-foreground leading-tight">{AMENITY_LABEL[key] ?? key}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Highlights */}
            {listing.highlights?.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Highlights</h2>
                <div className="flex flex-wrap gap-2">
                  {listing.highlights.map((h: string) => (
                    <span key={h} className="px-3.5 py-1.5 rounded-full text-sm font-medium bg-primary/8 text-primary border border-primary/20">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Map */}
            {listing.location_link && (
              <div>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Location</h2>
                <LocationMap
                  locationLink={listing.location_link}
                  locationArea={listing.location_area}
                  locationLandmark={listing.location_landmark}
                />
              </div>
            )}

            {/* Meta footer */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t border-border">
              {listing.views_count != null && (
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {listing.views_count} views
                </span>
              )}
              <span>
                Posted <FormattedDate date={listing.created_at} />
              </span>
            </div>
          </div>

          {/* ── Right column — contact sidebar ── */}
          <aside>
            <div className="sticky top-20 space-y-3">
              <div className="bg-white rounded-xl border border-border shadow-sm p-5 space-y-4">
                {/* Poster */}
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 overflow-hidden relative flex items-center justify-center text-primary font-semibold text-sm shrink-0">
                    {listing.poster_avatar ? (
                      <Image src={listing.poster_avatar} alt={listing.poster_name} fill className="object-cover" />
                    ) : (
                      listing.poster_name?.charAt(0) || "U"
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground text-sm flex items-center gap-1 truncate">
                      {listing.poster_name}
                      <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                    </p>
                    <p className="text-xs text-muted-foreground">Nirma University student</p>
                  </div>
                </div>

                <hr className="border-border" />

                {user ? (
                  <div className="space-y-2">
                    {contactVisible && contact ? (
                      <>
                        {contact.email && (
                          <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors py-1">
                            <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                            {contact.email}
                          </a>
                        )}
                        {contact.phone && (
                          <>
                            <p className="text-lg font-bold text-foreground tracking-wide pt-1">{contact.phone}</p>
                            <a href={`tel:${contact.phone}`} className="block">
                              <Button className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold gap-2 shadow-sm">
                                <Phone className="h-4 w-4" /> Call
                              </Button>
                            </a>
                            <a href={`https://wa.me/${contact.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="block">
                              <Button variant="outline" className="w-full h-10 rounded-xl font-semibold border-border gap-2 text-foreground">
                                <MessageSquare className="h-4 w-4 text-green-600" /> WhatsApp
                              </Button>
                            </a>
                          </>
                        )}
                        {!contact.email && !contact.phone && (
                          <p className="text-sm text-muted-foreground text-center py-2">No contact details available</p>
                        )}
                      </>
                    ) : (
                      <Button
                        onClick={async () => {
                          if (contact) { setContactVisible(true); return; }
                          setLoadingContact(true);
                          try {
                            const idToken = await user.getIdToken();
                            const res = await fetch(`/api/listings/${listingId}/contact`, {
                              headers: { Authorization: `Bearer ${idToken}` },
                            });
                            if (res.ok) {
                              setContact(await res.json());
                              setContactVisible(true);
                            }
                          } catch {}
                          finally { setLoadingContact(false); }
                        }}
                        disabled={loadingContact}
                        className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold"
                      >
                        {loadingContact ? "Loading…" : "Show contact"}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 text-center">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Sign in with your Nirma ID to view contact details
                    </p>
                    <Link href="/login" className="block">
                      <Button className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold">
                        Sign in to contact
                      </Button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Safety note — compact */}
              <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-100 rounded-xl">
                <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 leading-relaxed">
                  Never pay deposits before visiting in person.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
