"use client";

import React, { useState, useRef } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioCapsules } from "@/components/radio-capsules";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MapPin, IndianRupee, Sparkles, Camera, Upload, Trash2, Loader2, AlertCircle, CheckCircle2, Phone, Mail, Sofa } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import Image from "next/image";
import { LocationPicker } from "@/components/location-picker";
import { CreateFlowShell } from "@/components/create-flow-shell";
import { POST_ACCENT } from "@/lib/accent";

const MIN_PHOTOS = 2;
const MAX_PHOTOS = 5;

const AMENITIES = [
  { key: "wifi",         label: "WiFi",          emoji: "📶" },
  { key: "ac",           label: "AC",             emoji: "❄️" },
  { key: "fridge",       label: "Fridge",         emoji: "🧊" },
  { key: "tv",           label: "TV",             emoji: "📺" },
  { key: "washing",      label: "Washing Machine",emoji: "🫧" },
  { key: "kitchen",      label: "Kitchen",        emoji: "🍳" },
  { key: "power_backup", label: "Power Backup",   emoji: "🔋" },
  { key: "parking",      label: "Parking",        emoji: "🅿️" },
  { key: "cook",         label: "Cook",           emoji: "👨‍🍳" },
  { key: "geyser",       label: "Geyser",         emoji: "🚿" },
  { key: "gym",          label: "Gym",            emoji: "🏋️" },
  { key: "cctv",         label: "CCTV",           emoji: "📷" },
];

const HIGHLIGHTS = [
  "Veg only",
  "Attached washroom",
  "Attached balcony",
  "Gated society",
  "Newly built",
  "Separate washrooms",
  "Market nearby",
  "Public transport nearby",
  "Park nearby",
  "No restriction on timing",
  "House keeping",
  "Girls only building",
  "Close to Nirma",
];

const DRAFT_KEY = "listing_draft";

const DEFAULT_FORM = {
  type: "has_flat",
  title: "",
  description: "",
  locationArea: "",
  locationLandmark: "",
  locationLink: "",
  genderPreference: "any",
  moveInDate: "",
  rentSharePerPerson: "",
  roomType: "private",
  furnishing: "semi_furnished",
  deposit: "",
  sharePhone: true,
  amenities: [] as string[],
  highlights: [] as string[],
};

export default function CreateListingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasDraft, setHasDraft] = useState(false);

  const [formData, setFormData] = useState(() => {
    if (typeof window === "undefined") return DEFAULT_FORM;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) { setHasDraft(true); return { ...DEFAULT_FORM, ...JSON.parse(saved).form }; }
    } catch {}
    return DEFAULT_FORM;
  });

  const [photos, setPhotos] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return JSON.parse(saved).photos ?? [];
    } catch {}
    return [];
  });

  const [uploading, setUploading] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (field: string, value: unknown) => {
    setFormData((prev: typeof DEFAULT_FORM) => {
      const next = { ...prev, [field]: value };
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ form: next, photos })); } catch {}
      return next;
    });
  };

  const clearDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    setHasDraft(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remaining = MAX_PHOTOS - photos.length;
    const toUpload = files.slice(0, remaining);

    for (let i = 0; i < toUpload.length; i++) {
      const file = toUpload[i];
      setUploading(photos.length + i);
      try {
        const reader = new FileReader();
        await new Promise<void>((resolve) => {
          reader.readAsDataURL(file);
          reader.onload = async () => {
            const idToken = await user?.getIdToken();
            const res = await fetch("/api/upload", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${idToken}`
              },
              body: JSON.stringify({ image: reader.result })
            });
            const data = await res.json();
            if (data.url) {
              setPhotos(prev => {
                const next = [...prev, data.url];
                try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ form: formData, photos: next })); } catch {}
                return next;
              });
            }
            resolve();
          };
        });
      } catch (err) {
        console.error("Upload error:", err);
      }
    }
    setUploading(null);
    // reset input so same file can be re-selected
    e.target.value = "";
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => {
      const next = prev.filter((_, i) => i !== index);
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ form: formData, photos: next })); } catch {}
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.title.trim()) return setError("Title is required.");
    if (!formData.locationArea.trim()) return setError("Area / Society Name is required.");
    if (!formData.locationLink.trim()) return setError("Google Maps link is required.");
    if (!formData.rentSharePerPerson) return setError("Rent per person is required.");
    if (photos.length < MIN_PHOTOS) return setError(`Please upload at least ${MIN_PHOTOS} photos.`);

    // Basic URL check
    try { new URL(formData.locationLink); } catch {
      return setError("Please enter a valid URL for the location link (e.g. https://maps.google.com/...).");
    }

    setLoading(true);
    try {
      const idToken = await user?.getIdToken();
      const response = await fetch("/api/listings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({
          ...formData,
          photos,
          amenities: formData.amenities,
          highlights: formData.highlights,
          hasAc: formData.amenities.includes("ac"),
          vegOnly: formData.highlights.includes("Veg only"),
        })
      });

      if (response.ok) {
        clearDraft();
        const data = await response.json();
        router.push(`/item/${data.id}`);
      } else {
        const err = await response.json();
        console.log("Listing API error:", err);
        if (err.details) {
          const fields = Object.entries(err.details as Record<string, { _errors?: string[] }>)
            .filter(([k]) => k !== "_errors")
            .map(([k, v]) => `${k}: ${v._errors?.join(", ")}`)
            .join(" | ");
          setError(fields || err.error || "Validation failed");
        } else {
          setError(err.message || err.error || "Failed to create listing.");
        }
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
      console.error("Submission error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <CreateFlowShell
        eyebrow="Post a flat"
        title="Listing details"
        subtitle="Enter the flat details and publish."
        backHref="/post"
        backLabel="Back"
        steps={["Photos", "Location", "Contact"]}
      >
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Post a listing</h1>
              <p className="mt-0.5 text-sm text-slate-500">Publish the flat with its location and contact details.</p>
            </div>
            <Button variant="ghost" onClick={() => router.back()} className="rounded-xl font-medium text-slate-500 hover:text-slate-950">
              Cancel
            </Button>
          </div>

          {hasDraft && (
            <div className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-sm">
              <span className="text-amber-800 font-medium">Draft restored from your last session.</span>
              <button onClick={clearDraft} className="text-amber-700 underline underline-offset-2 text-xs font-semibold">Discard draft</button>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 flex items-start gap-3 text-sm font-medium">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Photos */}
            <Card className="rounded-xl border-border shadow-sm overflow-hidden">
              <CardHeader className="px-6 pt-6 pb-4 border-b border-border">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Camera className={`h-4 w-4 ${POST_ACCENT.text}`} />
                    Photos
                  </CardTitle>
                  <span className="text-sm text-muted-foreground">{photos.length}/{MAX_PHOTOS}</span>
                </div>
                <CardDescription className="text-sm">
                  Upload at least {MIN_PHOTOS} clear photos (max {MAX_PHOTOS}).
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                {/* Drop zone */}
                {photos.length < MAX_PHOTOS && uploading === null && (
                  <label className={`mb-4 flex h-28 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 transition-colors ${POST_ACCENT.hoverBorder} ${POST_ACCENT.hoverBgSoft}`}>
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground font-medium">Drag photos here or click to upload</span>
                    <input type="file" ref={fileInputRef} accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                  </label>
                )}
                {uploading !== null && (
                  <div className={`mb-4 flex h-28 w-full items-center justify-center gap-2 rounded-xl border-2 ${POST_ACCENT.tint30} ${POST_ACCENT.tint10}`}>
                    <Loader2 className={`h-5 w-5 animate-spin ${POST_ACCENT.text}`} />
                    <span className={`text-sm font-medium ${POST_ACCENT.text}`}>Uploading…</span>
                  </div>
                )}
                {photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {photos.map((url, i) => (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-border group">
                        <Image src={url} alt={`Photo ${i + 1}`} fill className="object-cover" />
                        <button
                          type="button"
                          onClick={() => removePhoto(i)}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl"
                        >
                          <Trash2 className="h-4 w-4 text-white" />
                        </button>
                        {i < MIN_PHOTOS && (
                          <div className="absolute bottom-1 left-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-green-400 drop-shadow" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {photos.length < MIN_PHOTOS && (
                  <p className="mt-3 text-xs text-amber-600 font-medium flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {MIN_PHOTOS - photos.length} more photo{MIN_PHOTOS - photos.length > 1 ? "s" : ""} required
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Listing Details */}
            <Card className="rounded-xl border-border shadow-sm overflow-hidden">
              <CardHeader className="px-6 pt-6 pb-4 border-b border-border">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Sparkles className={`h-4 w-4 ${POST_ACCENT.text}`} />
                  Listing Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Listing Title <span className="text-red-500">*</span></Label>
                  <Input
                    placeholder="e.g. Spacious 2BHK flat near Nirma Campus"
                    value={formData.title}
                    onChange={(e) => handleChange("title", e.target.value)}
                    required
                    className="h-10 rounded-xl"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Area / Society Name <span className="text-red-500">*</span></Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="e.g. SG Road, Gota"
                        value={formData.locationArea}
                        onChange={(e) => handleChange("locationArea", e.target.value)}
                        required
                        className="h-10 pl-9 rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Landmark</Label>
                    <Input
                      placeholder="e.g. Behind Satyamev Royal"
                      value={formData.locationLandmark}
                      onChange={(e) => handleChange("locationLandmark", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Flat Location <span className="text-red-500">*</span></Label>
                  <LocationPicker
                    value={formData.locationLink}
                    onChange={(url) => handleChange("locationLink", url)}
                    onAddressChange={({ area, landmark }) => {
                      if (area && !formData.locationArea) handleChange("locationArea", area);
                      if (landmark && !formData.locationLandmark) handleChange("locationLandmark", landmark);
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Description</Label>
                  <Textarea
                    placeholder="Tell us more about the flat, house rules, or what kind of flatmate you're looking for..."
                    className="min-h-[100px] rounded-xl resize-none p-3"
                    value={formData.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Rent & Preferences */}
            <Card className="rounded-xl border-border shadow-sm overflow-hidden">
              <CardHeader className="px-6 pt-6 pb-4 border-b border-border">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <IndianRupee className={`h-4 w-4 ${POST_ACCENT.text}`} />
                  Rent & Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Rent per Person <span className="text-red-500">*</span></Label>
                    <Input type="number" placeholder="e.g. 7000" value={formData.rentSharePerPerson} onChange={(e) => handleChange("rentSharePerPerson", e.target.value)} required className="h-10 rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Deposit</Label>
                    <Input type="number" placeholder="e.g. 15000" value={formData.deposit} onChange={(e) => handleChange("deposit", e.target.value)} className="h-10 rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Available From</Label>
                    <Input type="date" value={formData.moveInDate} onChange={(e) => handleChange("moveInDate", e.target.value)} className="h-10 rounded-xl" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Room Type</Label>
                    <RadioCapsules
                      value={formData.roomType}
                      onChange={(val) => handleChange("roomType", val)}
                      options={[
                        { value: "private", label: "Private Room" },
                        { value: "shared", label: "Shared Room" },
                      ]}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Furnishing</Label>
                    <RadioCapsules
                      value={formData.furnishing}
                      onChange={(val) => handleChange("furnishing", val)}
                      options={[
                        { value: "unfurnished", label: "Unfurnished" },
                        { value: "semi_furnished", label: "Semi-Furnished" },
                        { value: "furnished", label: "Fully Furnished" },
                      ]}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Gender Preference</Label>
                    <RadioCapsules
                      value={formData.genderPreference}
                      onChange={(val) => handleChange("genderPreference", val)}
                      options={[
                        { value: "any", label: "Any" },
                        { value: "male", label: "Boys only", emoji: "👦" },
                        { value: "female", label: "Girls only", emoji: "👧" },
                      ]}
                    />
                  </div>
                </div>

              </CardContent>
            </Card>

            {/* Amenities & Highlights */}
            <Card className="rounded-xl border-border shadow-sm overflow-hidden">
              <CardHeader className="px-6 pt-6 pb-4 border-b border-border">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Sofa className={`h-4 w-4 ${POST_ACCENT.text}`} />
                  Amenities & Highlights
                </CardTitle>
                <CardDescription className="text-xs mt-1">Select what your flat offers. This helps seekers filter better.</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Amenities grid */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-4">Amenities</p>
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-3">
                    {AMENITIES.map((a) => {
                      const selected = formData.amenities.includes(a.key);
                      return (
                        <button
                          key={a.key}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? formData.amenities.filter((x: string) => x !== a.key)
                              : [...formData.amenities, a.key];
                            handleChange("amenities", next);
                          }}
                          className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all text-center ${
                            selected
                              ? `${POST_ACCENT.hoverBorder} ${POST_ACCENT.tint5}`
                              : "border-border bg-muted/40 hover:border-muted-foreground/30"
                          }`}
                        >
                          <span className="text-2xl leading-none">{a.emoji}</span>
                          <span className={`text-[11px] font-medium leading-tight ${selected ? POST_ACCENT.text : "text-muted-foreground"}`}>{a.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Highlights chips */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Highlights</p>
                  <div className="flex flex-wrap gap-2">
                    {HIGHLIGHTS.map((h) => {
                      const selected = formData.highlights.includes(h);
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? formData.highlights.filter((x: string) => x !== h)
                              : [...formData.highlights, h];
                            handleChange("highlights", next);
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-all ${
                            selected
                              ? `${POST_ACCENT.hoverBorder} ${POST_ACCENT.tint10} ${POST_ACCENT.text}`
                              : "border-border bg-muted/40 text-muted-foreground hover:border-muted-foreground/40"
                          }`}
                        >
                          {h}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact */}
            <Card className="rounded-xl border-border shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Contact</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start gap-3 text-sm text-foreground">
                  <Mail className={`h-4 w-4 mt-0.5 shrink-0 ${POST_ACCENT.text}`} />
                  <div>
                    <p className="font-medium">Nirma email is always shared</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Seekers can reach you via your @nirmauni.ac.in address by default.</p>
                  </div>
                </div>
                <label className="flex items-start gap-3 cursor-pointer group">
                  <Checkbox
                    id="sharePhone"
                    checked={formData.sharePhone}
                    onCheckedChange={(val) => handleChange("sharePhone", val === true)}
                    className="mt-0.5"
                  />
                  <div>
                      <p className={`flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors ${POST_ACCENT.groupHoverText}`}>
                      <Phone className="h-3.5 w-3.5" />
                      Also share my phone number
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">Logged-in seekers can reveal your number to call or WhatsApp you directly.</p>
                  </div>
                </label>
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-3 pb-8">
              <Button type="button" variant="ghost" onClick={() => router.back()} className="h-10 px-6 rounded-xl font-medium text-muted-foreground">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || photos.length < MIN_PHOTOS}
                className={`h-10 px-10 rounded-xl font-semibold shadow-sm disabled:opacity-60 ${POST_ACCENT.bg} ${POST_ACCENT.hoverBg}`}
              >
                {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Posting…</> : "Post Listing"}
              </Button>
            </div>
          </form>
      </CreateFlowShell>
    </ProtectedRoute>
  );
}
