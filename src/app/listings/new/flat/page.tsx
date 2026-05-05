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
import { MapPin, IndianRupee, Sparkles, Camera, Upload, Trash2, Loader2, AlertCircle, CheckCircle2, Phone, Mail, Sofa, Snowflake, Users, BedDouble, Wifi, Refrigerator, Tv2, Waves, UtensilsCrossed, BatteryCharging, CarFront, ChefHat, Flame, Dumbbell, ShieldCheck } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import Image from "next/image";
import { LocationPicker } from "@/components/location-picker";
import { CreateFlowShell } from "@/components/create-flow-shell";
import { POST_ACCENT } from "@/lib/accent";
import { LISTING_SIZE_OPTIONS } from "@/constants";

const MIN_PHOTOS = 2;
const MAX_PHOTOS = 5;

const AMENITIES = [
  { key: "wifi",         label: "WiFi" },
  { key: "ac",           label: "AC" },
  { key: "fridge",       label: "Fridge" },
  { key: "tv",           label: "TV" },
  { key: "washing",      label: "Washing Machine" },
  { key: "kitchen",      label: "Kitchen" },
  { key: "power_backup", label: "Power Backup" },
  { key: "parking",      label: "Parking" },
  { key: "cook",         label: "Cook" },
  { key: "geyser",       label: "Geyser" },
  { key: "gym",          label: "Gym" },
  { key: "cctv",         label: "CCTV" },
];
const AMENITY_ICON: Record<string, React.ElementType> = {
  wifi: Wifi,
  ac: Snowflake,
  fridge: Refrigerator,
  tv: Tv2,
  washing: Waves,
  kitchen: UtensilsCrossed,
  power_backup: BatteryCharging,
  parking: CarFront,
  cook: ChefHat,
  geyser: Flame,
  gym: Dumbbell,
  cctv: ShieldCheck,
};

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
  "Close to campus",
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
  size: "",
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
            if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              setError(err.error || `Upload failed (${res.status})`);
              resolve();
              return;
            }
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
        setError("Upload failed. Please try again.");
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
    if (!formData.size) return setError("Flat size is required.");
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
        router.push(`/listings/${data.id}`);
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
        backHref="/post"
        backLabel="Back"
      >
        {hasDraft && (
          <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
            <span className="font-medium text-amber-800">Draft restored from your last session.</span>
            <button onClick={clearDraft} className="shrink-0 text-xs font-semibold text-amber-700 underline underline-offset-2">
              Discard draft
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-10">
          <section className="space-y-4 border-b border-slate-200 pb-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Camera className={`h-4 w-4 ${POST_ACCENT.text}`} />
                Photos
              </h2>
              <span className="text-sm font-medium text-slate-500">{photos.length}/{MAX_PHOTOS}</span>
            </div>

            {photos.length < MAX_PHOTOS && uploading === null && (
              <label className={`flex min-h-28 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center transition-colors ${POST_ACCENT.hoverBorder} ${POST_ACCENT.hoverBgSoft}`}>
                <Upload className="h-5 w-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-700">Upload photos</span>
                <span className="text-xs text-slate-500">Drag files here or click to browse</span>
                <input type="file" ref={fileInputRef} accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              </label>
            )}

            {uploading !== null && (
              <div className={`flex min-h-28 w-full items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-slate-50 ${POST_ACCENT.tint10}`}>
                <Loader2 className={`h-5 w-5 animate-spin ${POST_ACCENT.text}`} />
                <span className="text-sm font-medium text-slate-700">Uploading…</span>
              </div>
            )}

            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {photos.map((url, i) => (
                  <div key={i} className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                    <Image src={url} alt={`Photo ${i + 1}`} fill sizes="(max-width: 640px) 33vw, 20vw" className="object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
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
              <p className="flex items-center gap-1.5 text-xs font-medium text-amber-600">
                <AlertCircle className="h-3.5 w-3.5" />
                {MIN_PHOTOS - photos.length} more photo{MIN_PHOTOS - photos.length > 1 ? "s" : ""} required
              </p>
            )}
          </section>

          <section className="space-y-5 border-b border-slate-200 pb-8">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Sparkles className={`h-4 w-4 ${POST_ACCENT.text}`} />
              Listing details
            </h2>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Listing title <span className="text-red-500">*</span></Label>
              <Input
                placeholder="Spacious 2BHK near campus"
                value={formData.title}
                onChange={(e) => handleChange("title", e.target.value)}
                required
                className="h-11 rounded-2xl border-slate-200 bg-white"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Area / society name <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="SG Road, Gota"
                    value={formData.locationArea}
                    onChange={(e) => handleChange("locationArea", e.target.value)}
                    required
                    className="h-11 rounded-2xl border-slate-200 bg-white pl-9"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Landmark</Label>
                <Input
                  placeholder="Behind Satyamev Royal"
                  value={formData.locationLandmark}
                  onChange={(e) => handleChange("locationLandmark", e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Flat location <span className="text-red-500">*</span></Label>
              <LocationPicker
                value={formData.locationLink}
                onChange={(url) => handleChange("locationLink", url)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</Label>
              <Textarea
                placeholder="Short note on the flat, society, and rules"
                className="min-h-[120px] resize-none rounded-2xl border-slate-200 bg-white p-4"
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
              />
            </div>
          </section>

          <section className="space-y-5 border-b border-slate-200 pb-8">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <IndianRupee className={`h-4 w-4 ${POST_ACCENT.text}`} />
              Rent & preferences
            </h2>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Rent per person <span className="text-red-500">*</span></Label>
                <Input
                  type="number"
                  placeholder="7000"
                  value={formData.rentSharePerPerson}
                  onChange={(e) => handleChange("rentSharePerPerson", e.target.value)}
                  required
                  className="h-11 rounded-2xl border-slate-200 bg-white"
                />
              </div>
              <div className="space-y-2 md:col-span-3">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Flat size <span className="text-red-500">*</span></Label>
                <RadioCapsules
                  value={formData.size}
                  onChange={(val) => handleChange("size", val)}
                  options={LISTING_SIZE_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Deposit</Label>
                <Input
                  type="number"
                  placeholder="15000"
                  value={formData.deposit}
                  onChange={(e) => handleChange("deposit", e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Available from</Label>
                <Input
                  type="date"
                  value={formData.moveInDate}
                  onChange={(e) => handleChange("moveInDate", e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Room type</Label>
                <RadioCapsules
                  value={formData.roomType}
                  onChange={(val) => handleChange("roomType", val)}
                  options={[
                    { value: "private", label: "Private room", icon: BedDouble },
                    { value: "shared", label: "Shared room", icon: BedDouble },
                  ]}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Furnishing</Label>
                <RadioCapsules
                  value={formData.furnishing}
                  onChange={(val) => handleChange("furnishing", val)}
                  options={[
                    { value: "unfurnished", label: "Unfurnished", icon: Sofa },
                    { value: "semi_furnished", label: "Semi-furnished", icon: Sofa },
                    { value: "furnished", label: "Fully furnished", icon: Sofa },
                  ]}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Gender preference</Label>
                <RadioCapsules
                  value={formData.genderPreference}
                  onChange={(val) => handleChange("genderPreference", val)}
                  options={[
                    { value: "any", label: "Any", icon: Users },
                    { value: "male", label: "Boys only", icon: Users },
                    { value: "female", label: "Girls only", icon: Users },
                  ]}
                />
              </div>
            </div>
          </section>

          <section className="space-y-5 border-b border-slate-200 pb-8">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Sofa className={`h-4 w-4 ${POST_ACCENT.text}`} />
              Amenities & highlights
            </h2>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Amenities</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {AMENITIES.map((a) => {
                  const selected = formData.amenities.includes(a.key);
                  const Icon = AMENITY_ICON[a.key] ?? Sparkles;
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
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
                        selected
                          ? `${POST_ACCENT.hoverBorder} ${POST_ACCENT.bgSoft}`
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${selected ? POST_ACCENT.text : "text-slate-500"}`} />
                      <span className={`text-sm font-medium ${selected ? POST_ACCENT.text : "text-slate-700"}`}>{a.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Highlights</p>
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
                      className={`rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
                        selected
                          ? `${POST_ACCENT.hoverBorder} ${POST_ACCENT.bgSoft} ${POST_ACCENT.text}`
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold text-slate-950">Contact</h2>
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start gap-3 text-sm text-slate-700">
                <Mail className={`mt-0.5 h-4 w-4 shrink-0 ${POST_ACCENT.text}`} />
                <p className="font-medium">Verified email is shared</p>
              </div>
              <label className="flex items-start gap-3 cursor-pointer group">
                <Checkbox
                  id="sharePhone"
                  checked={formData.sharePhone}
                  onCheckedChange={(val) => handleChange("sharePhone", val === true)}
                  className="mt-0.5"
                />
                <div>
                  <p className={`flex items-center gap-1.5 text-sm font-medium text-slate-700 transition-colors ${POST_ACCENT.groupHoverText}`}>
                    <Phone className="h-3.5 w-3.5" />
                    Also share my phone number
                  </p>
                </div>
              </label>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => router.back()} className="h-11 rounded-2xl px-6 font-medium text-slate-500 hover:text-slate-950">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || photos.length < MIN_PHOTOS}
              className={`h-11 rounded-2xl px-8 font-semibold shadow-sm disabled:opacity-60 ${POST_ACCENT.bg} ${POST_ACCENT.hoverBg}`}
            >
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Posting…</> : "Post listing"}
            </Button>
          </div>
        </form>
      </CreateFlowShell>
    </ProtectedRoute>
  );
}
