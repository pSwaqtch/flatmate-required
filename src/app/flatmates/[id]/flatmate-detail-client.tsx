"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { FormattedDate } from "@/components/formatted-date";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, MapPin, Users, GraduationCap,
  ShieldCheck, Phone, MessageSquare, Calendar, IndianRupee, Mail,
} from "lucide-react";
import { toast } from "sonner";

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

const ROOM_TYPE_LABEL: Record<string, string> = {
  private: "Private room",
  shared: "Shared room",
  any: "Either",
};

const GENDER_PREF_LABEL: Record<string, string> = {
  male: "Male flatmates only",
  female: "Female flatmates only",
  any: "No preference",
};

function initials(name: string) {
  return (name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function FlatmateDetailClient({
  profile: initialProfile,
  profileId,
}: {
  profile: any;
  profileId: string;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [profile] = useState<any>(initialProfile);
  const [contact, setContact] = useState<{ email: string | null; phone: string | null } | null>(null);
  const [contactVisible, setContactVisible] = useState(false);
  const [loadingContact, setLoadingContact] = useState(false);

  const handleRevealContact = async () => {
    if (contact) { setContactVisible(true); return; }
    if (!user) { router.push("/login"); return; }
    setLoadingContact(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/flatmates/${profileId}/contact`, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setContact(data);
        setContactVisible(true);
      } else {
        toast.error("Could not load contact details");
      }
    } catch {
      toast.error("Could not load contact details");
    } finally {
      setLoadingContact(false);
    }
  };

  if (!profile) {
    return (
      <div className="text-center py-24 space-y-3">
        <h2 className="text-xl font-semibold">Profile not found</h2>
        <p className="text-muted-foreground text-sm">This profile may have been removed.</p>
        <Button onClick={() => router.push("/listings?tab=flatmates")} variant="outline" className="rounded-xl mt-2">
          Back to seekers
        </Button>
      </div>
    );
  }

  const budget =
    profile.budget_min && profile.budget_max
      ? `₹${profile.budget_min.toLocaleString()} – ₹${profile.budget_max.toLocaleString()}/mo`
      : profile.budget_max
      ? `Up to ₹${profile.budget_max.toLocaleString()}/mo`
      : profile.budget_min
      ? `From ₹${profile.budget_min.toLocaleString()}/mo`
      : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Back */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="grid md:grid-cols-[1fr_280px] gap-6 items-start">
          {/* Left — main info */}
          <div className="space-y-5">
            {/* Identity card */}
            <div className="bg-white rounded-xl border border-border p-6 flex items-start gap-4">
              <div className="h-16 w-16 rounded-xl border border-border bg-primary/10 overflow-hidden relative shrink-0">
                {profile.avatar_url ? (
                  <Image src={profile.avatar_url} alt={profile.full_name} fill className="object-cover" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-xl font-bold text-primary">
                    {initials(profile.full_name)}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold text-foreground">{profile.full_name}</h1>
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  {profile.gender && (
                    <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full capitalize">
                      {profile.gender}
                    </span>
                  )}
                </div>
                {(profile.branch || profile.year_of_study) && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {[profile.branch, profile.year_of_study && `${profile.year_of_study}${ordinal(profile.year_of_study)} year`]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Updated <FormattedDate date={profile.updated_at} />
                </p>
              </div>
            </div>

            {/* Key details */}
            <div className="bg-white rounded-xl border border-border divide-y divide-border">
              {budget && (
                <div className="flex items-center gap-3 px-5 py-4">
                  <IndianRupee className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium tracking-wide mb-0.5">Budget</p>
                    <p className="font-semibold text-foreground">{budget}</p>
                  </div>
                </div>
              )}
              {profile.preferred_areas?.length > 0 && (
                <div className="flex items-start gap-3 px-5 py-4">
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium tracking-wide mb-0.5">Preferred areas</p>
                    <p className="font-medium text-foreground">{profile.preferred_areas.join(", ")}</p>
                  </div>
                </div>
              )}
              {profile.move_in_date && (
                <div className="flex items-center gap-3 px-5 py-4">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium tracking-wide mb-0.5">Move-in by</p>
                    <p className="font-medium text-foreground">
                      <FormattedDate date={profile.move_in_date} options={{ day: "numeric", month: "long", year: "numeric" }} />
                    </p>
                  </div>
                </div>
              )}
              {profile.room_type && (
                <div className="flex items-center gap-3 px-5 py-4">
                  <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium tracking-wide mb-0.5">Room preference</p>
                    <p className="font-medium text-foreground">{ROOM_TYPE_LABEL[profile.room_type] ?? profile.room_type}</p>
                  </div>
                </div>
              )}
              {profile.gender_preference && (
                <div className="flex items-center gap-3 px-5 py-4">
                  <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium tracking-wide mb-0.5">Flatmate preference</p>
                    <p className="font-medium text-foreground">{GENDER_PREF_LABEL[profile.gender_preference] ?? profile.gender_preference}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Amenities wanted */}
            {profile.amenities?.length > 0 && (
              <div className="bg-white rounded-xl border border-border p-5">
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-4">Amenities needed</h2>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                  {(profile.amenities as string[]).map((key) => (
                    <div key={key} className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-muted/50 border border-border text-center">
                      <span className="text-xl leading-none">{AMENITY_EMOJI[key] ?? "✨"}</span>
                      <span className="text-[10px] font-medium text-muted-foreground leading-tight">{AMENITY_LABEL[key] ?? key}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Highlights wanted */}
            {profile.highlights?.length > 0 && (
              <div className="bg-white rounded-xl border border-border p-5">
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Looking for</h2>
                <div className="flex flex-wrap gap-2">
                  {(profile.highlights as string[]).map((h) => (
                    <span key={h} className="px-3 py-1.5 rounded-full text-sm font-medium bg-primary/8 text-primary border border-primary/20">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* About */}
            {profile.about && (
              <div className="bg-white rounded-xl border border-border p-5">
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">About</h2>
                <p className="text-sm text-foreground leading-relaxed">{profile.about}</p>
              </div>
            )}
          </div>

          {/* Right — contact sidebar */}
          <div className="space-y-3">
            <div className="bg-white rounded-xl border border-border p-5 space-y-3">
              <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wide">Contact</p>
              {contactVisible && contact ? (
                <div className="space-y-2">
                  {contact.email && (
                    <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors">
                      <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                      {contact.email}
                    </a>
                  )}
                  {contact.phone && (
                    <>
                      <p className="text-lg font-bold text-foreground pt-1">{contact.phone}</p>
                      <a href={`tel:${contact.phone}`} className="block">
                        <Button className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 font-semibold gap-2">
                          <Phone className="h-4 w-4" /> Call
                        </Button>
                      </a>
                      <a href={`https://wa.me/91${contact.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="block">
                        <Button variant="outline" className="w-full h-10 rounded-xl border-border font-semibold gap-2">
                          <MessageSquare className="h-4 w-4 text-green-600" /> WhatsApp
                        </Button>
                      </a>
                    </>
                  )}
                  {!contact.phone && (
                    <p className="text-xs text-muted-foreground">Phone number not shared by this user.</p>
                  )}
                </div>
              ) : (
                <Button
                  onClick={handleRevealContact}
                  disabled={loadingContact}
                  className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 font-semibold"
                >
                  {loadingContact ? "Loading…" : "Show contact"}
                </Button>
              )}
            </div>

            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 leading-relaxed">
              Always meet in a public place first. Never pay deposit without visiting.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
