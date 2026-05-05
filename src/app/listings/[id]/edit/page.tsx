"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  BatteryCharging,
  Camera,
  CarFront,
  CheckCircle2,
  ChefHat,
  Dumbbell,
  Flame,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Refrigerator,
  ShieldCheck,
  Snowflake,
  Sofa,
  Sparkles,
  Trash2,
  Upload,
  Tv2,
  UtensilsCrossed,
  Waves,
  Wifi,
} from "lucide-react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioCapsules } from "@/components/radio-capsules";
import { LocationPicker } from "@/components/location-picker";
import { CreateFlowShell } from "@/components/create-flow-shell";
import { POST_ACCENT } from "@/lib/accent";
import { LISTING_SIZE_OPTIONS } from "@/constants";

const MIN_PHOTOS = 2;
const MAX_PHOTOS = 5;

const AMENITIES = [
  { key: "wifi", label: "WiFi" },
  { key: "ac", label: "AC" },
  { key: "fridge", label: "Fridge" },
  { key: "tv", label: "TV" },
  { key: "washing", label: "Washing Machine" },
  { key: "kitchen", label: "Kitchen" },
  { key: "power_backup", label: "Power Backup" },
  { key: "parking", label: "Parking" },
  { key: "cook", label: "Cook" },
  { key: "geyser", label: "Geyser" },
  { key: "gym", label: "Gym" },
  { key: "cctv", label: "CCTV" },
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

type FormState = {
  title: string;
  description: string;
  locationArea: string;
  locationLandmark: string;
  locationLink: string;
  genderPreference: string;
  moveInDate: string;
  rentSharePerPerson: string;
  size: string;
  roomType: string;
  furnishing: string;
  deposit: string;
  sharePhone: boolean;
  amenities: string[];
  highlights: string[];
};

const DEFAULT_FORM: FormState = {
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
  amenities: [],
  highlights: [],
};

export default function EditListingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const listingId = params.id as string;

  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState | "photos", boolean>>>({});
  const [formData, setFormData] = useState<FormState>(DEFAULT_FORM);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasFieldError = (field: keyof FormState | "photos") => Boolean(fieldErrors[field]);
  const submitError = error || (Object.keys(fieldErrors).length > 0 ? "Please fix the highlighted fields and try again." : "");

  useEffect(() => {
    if (!user || !listingId) return;

    let mounted = true;

    (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch(`/api/listings/${listingId}`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });

        if (!res.ok) {
          router.push("/account");
          return;
        }

        const data = await res.json();
        if (!mounted) return;

        setFormData({
          title: data.title || "",
          description: data.description || "",
          locationArea: data.location_area || "",
          locationLandmark: data.location_landmark || "",
          locationLink: data.location_link || "",
          genderPreference: data.gender_preference || "any",
          moveInDate: data.move_in_date ? data.move_in_date.split("T")[0] : "",
          rentSharePerPerson: data.rent_share_per_person || "",
          size: data.size || "",
          roomType: data.room_type || "private",
          furnishing: data.furnishing || "semi_furnished",
          deposit: data.deposit || "",
          sharePhone: Boolean(data.share_phone ?? true),
          amenities: Array.isArray(data.amenities) ? data.amenities : [],
          highlights: Array.isArray(data.highlights) ? data.highlights : [],
        });
        setPhotos(Array.isArray(data.photos) ? data.photos : []);
      } catch (err) {
        console.error("Error fetching listing:", err);
        router.push("/account");
      } finally {
        if (mounted) setInitialLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [listingId, router, user]);

  const handleChange = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remaining = MAX_PHOTOS - photos.length;
    const toUpload = files.slice(0, remaining);
    setUploading(true);

    for (const file of toUpload) {
      const reader = new FileReader();
      await new Promise<void>((resolve) => {
        reader.readAsDataURL(file);
        reader.onload = async () => {
          const idToken = await user?.getIdToken();
          const res = await fetch("/api/upload", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({ image: reader.result }),
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setError(err.error || `Upload failed (${res.status})`);
            resolve();
            return;
          }
          const data = await res.json();
          if (data.url) {
            setPhotos((prev) => [...prev, data.url]);
          }
          resolve();
        };
      });
    }

    setUploading(false);
    e.target.value = "";
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const nextFieldErrors: Partial<Record<keyof FormState | "photos", boolean>> = {};
    if (!formData.title.trim()) nextFieldErrors.title = true;
    if (!formData.locationArea.trim()) nextFieldErrors.locationArea = true;
    if (!formData.locationLink.trim()) nextFieldErrors.locationLink = true;
    if (!formData.rentSharePerPerson) nextFieldErrors.rentSharePerPerson = true;
    if (!formData.size) nextFieldErrors.size = true;
    if (photos.length < MIN_PHOTOS) nextFieldErrors.photos = true;

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      if (nextFieldErrors.title) return setError("Title is required.");
      if (nextFieldErrors.locationArea) return setError("Area / Society Name is required.");
      if (nextFieldErrors.locationLink) return setError("Please pick a location on the map.");
      if (nextFieldErrors.rentSharePerPerson) return setError("Rent per person is required.");
      if (nextFieldErrors.size) return setError("Flat size is required.");
      if (nextFieldErrors.photos) return setError(`Please keep at least ${MIN_PHOTOS} photos.`);
    }

    setLoading(true);
    try {
      const idToken = await user?.getIdToken();
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          location_area: formData.locationArea,
          location_landmark: formData.locationLandmark,
          location_link: formData.locationLink,
          gender_preference: formData.genderPreference,
          move_in_date: formData.moveInDate || undefined,
          rent_share_per_person: formData.rentSharePerPerson,
          size: formData.size,
          room_type: formData.roomType,
          furnishing: formData.furnishing,
          deposit: formData.deposit || undefined,
          share_phone: formData.sharePhone,
          amenities: formData.amenities,
          highlights: formData.highlights,
          photos,
        }),
      });

      if (res.ok) {
        router.push(`/listings/${listingId}`);
      } else {
        const err = await res.json();
        setError(err.message || err.error || "Failed to save changes.");
      }
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <ProtectedRoute>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <CreateFlowShell eyebrow="Edit listing" title="Update listing details" backHref={`/listings/${listingId}`} backLabel="Back">
        <form onSubmit={handleSubmit} className="space-y-8">
            <section className="space-y-4 border-b border-slate-200 pb-7">
              <div className="flex items-center justify-between gap-3">
                <h2 className={`flex items-center gap-2 text-sm font-semibold ${hasFieldError("photos") ? "text-red-600" : "text-slate-950"}`}>
                  <Camera className={`h-4 w-4 ${hasFieldError("photos") ? "text-red-500" : "text-slate-500"}`} />
                  Photos
                </h2>
                <span className={`text-xs font-medium ${hasFieldError("photos") ? "text-red-500" : "text-slate-500"}`}>
                  {photos.length}/{MAX_PHOTOS}
                </span>
              </div>

                {photos.length < MAX_PHOTOS && !uploading ? (
                <label className={`flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border border-dashed px-4 py-6 text-center transition-colors hover:bg-slate-100 ${
                  hasFieldError("photos") ? "border-red-200 bg-red-50 hover:border-red-300" : "border-slate-200 bg-slate-50 hover:border-slate-300"
                }`}>
                  <Upload className="h-5 w-5 text-slate-500" />
                  <span className={`text-sm font-medium ${hasFieldError("photos") ? "text-red-700" : "text-slate-700"}`}>Upload more photos</span>
                  <span className={`text-xs ${hasFieldError("photos") ? "text-red-500" : "text-slate-500"}`}>Drag files here or click to browse</span>
                  <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                </label>
              ) : null}

              {uploading ? (
                <div className="flex min-h-28 items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white">
                  <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
                  <span className="text-sm font-medium text-slate-700">Uploading…</span>
                </div>
              ) : null}

              {photos.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                  {photos.map((url, index) => (
                    <div key={url + index} className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                      <Image src={url} alt={`Photo ${index + 1}`} fill sizes="(max-width: 768px) 33vw, 20vw" className="object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute inset-0 flex items-center justify-center bg-slate-950/50 opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4 text-white" />
                      </button>
                      {index < MIN_PHOTOS ? (
                        <div className="absolute bottom-2 left-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 drop-shadow" />
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}

              {photos.length < MIN_PHOTOS ? (
                <p className={`flex items-center gap-1.5 text-xs font-medium ${hasFieldError("photos") ? "text-red-600" : "text-amber-600"}`}>
                  <AlertCircle className="h-3.5 w-3.5" />
                  {MIN_PHOTOS - photos.length} more photo{MIN_PHOTOS - photos.length > 1 ? "s" : ""} required
                </p>
              ) : null}
            </section>

            <section className="space-y-4 border-b border-slate-200 pb-7">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Sparkles className="h-4 w-4 text-slate-500" />
                Listing details
              </h2>

              <div className="space-y-2">
                <Label className={`text-xs font-semibold uppercase tracking-[0.2em] ${fieldErrors.title ? "text-red-500" : "text-slate-500"}`}>Listing title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                  placeholder="e.g. Spacious 2BHK flat near campus"
                  aria-invalid={hasFieldError("title")}
                  className={`h-11 rounded-2xl bg-white ${
                    hasFieldError("title") ? "border-red-200 ring-1 ring-red-100" : "border-slate-200"
                  }`}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className={`text-xs font-semibold uppercase tracking-[0.2em] ${fieldErrors.locationArea ? "text-red-500" : "text-slate-500"}`}>Area / society</Label>
                  <div className="relative">
                    <MapPin className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${hasFieldError("locationArea") ? "text-red-400" : "text-slate-400"}`} />
                    <Input
                      value={formData.locationArea}
                      onChange={(e) => handleChange("locationArea", e.target.value)}
                      placeholder="e.g. SG Road, Gota"
                      aria-invalid={hasFieldError("locationArea")}
                      className={`h-11 rounded-2xl bg-white pl-10 ${
                        hasFieldError("locationArea") ? "border-red-200 ring-1 ring-red-100" : "border-slate-200"
                      }`}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className={`text-xs font-semibold uppercase tracking-[0.2em] ${hasFieldError("locationLandmark") ? "text-red-500" : "text-slate-500"}`}>Landmark</Label>
                  <Input
                    value={formData.locationLandmark}
                    onChange={(e) => handleChange("locationLandmark", e.target.value)}
                    placeholder="e.g. Behind Satyamev Royal"
                    aria-invalid={hasFieldError("locationLandmark")}
                    className={`h-11 rounded-2xl bg-white ${hasFieldError("locationLandmark") ? "border-red-200 ring-1 ring-red-100" : "border-slate-200"}`}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className={`text-xs font-semibold uppercase tracking-[0.2em] ${hasFieldError("locationLink") ? "text-red-500" : "text-slate-500"}`}>Flat location</Label>
                <LocationPicker value={formData.locationLink} onChange={(url) => handleChange("locationLink", url)} hasError={hasFieldError("locationLink")} />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="A short, direct note about the flat, the setup, or anything important."
                  className="min-h-[120px] resize-none rounded-2xl border-slate-200 bg-white p-4"
                />
              </div>
            </section>

            <section className="space-y-5 border-b border-slate-200 pb-7">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <IndianRupee className="h-4 w-4 text-slate-500" />
                Rent and preferences
              </h2>

              <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label className={`text-xs font-semibold uppercase tracking-[0.2em] ${hasFieldError("rentSharePerPerson") ? "text-red-500" : "text-slate-500"}`}>Rent per person</Label>
                <Input
                  type="number"
                  value={formData.rentSharePerPerson}
                    onChange={(e) => handleChange("rentSharePerPerson", e.target.value)}
                    placeholder="7000"
                    aria-invalid={hasFieldError("rentSharePerPerson")}
                  className={`h-11 rounded-2xl bg-white ${
                    hasFieldError("rentSharePerPerson") ? "border-red-200 ring-1 ring-red-100" : "border-slate-200"
                  }`}
                />
              </div>
              <div className="space-y-2 md:col-span-3">
                <Label className={`text-xs font-semibold uppercase tracking-[0.2em] ${hasFieldError("size") ? "text-red-500" : "text-slate-500"}`}>Flat size</Label>
                <RadioCapsules
                  value={formData.size}
                  onChange={(val) => handleChange("size", val)}
                  options={LISTING_SIZE_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Deposit</Label>
                <Input type="number" value={formData.deposit} onChange={(e) => handleChange("deposit", e.target.value)} placeholder="15000" className="h-11 rounded-2xl border-slate-200 bg-white" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Available from</Label>
                  <Input type="date" value={formData.moveInDate} onChange={(e) => handleChange("moveInDate", e.target.value)} className="h-11 rounded-2xl border-slate-200 bg-white" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Gender preference</Label>
                <RadioCapsules
                  value={formData.genderPreference}
                  onChange={(val) => handleChange("genderPreference", val)}
                  options={[
                    { value: "any", label: "Any" },
                    { value: "male", label: "Boys only" },
                    { value: "female", label: "Girls only" },
                  ]}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Room type</Label>
                <RadioCapsules
                  value={formData.roomType}
                  onChange={(val) => handleChange("roomType", val)}
                  options={[
                    { value: "private", label: "Private room" },
                    { value: "shared", label: "Shared room" },
                    { value: "entire_flat", label: "Entire flat" },
                  ]}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Furnishing</Label>
                <RadioCapsules
                  value={formData.furnishing}
                  onChange={(val) => handleChange("furnishing", val)}
                  options={[
                    { value: "unfurnished", label: "Unfurnished" },
                    { value: "semi_furnished", label: "Semi-furnished" },
                    { value: "furnished", label: "Furnished" },
                  ]}
                />
              </div>
            </section>

            <section className="space-y-5 border-b border-slate-200 pb-7">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Sofa className={`h-4 w-4 ${POST_ACCENT.text}`} />
                Amenities & highlights
              </h2>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Amenities</p>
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
                            ? "border-slate-950 bg-slate-50 shadow-sm"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${selected ? POST_ACCENT.text : "text-slate-500"}`} />
                        <span className={`text-sm font-semibold ${selected ? POST_ACCENT.text : "text-slate-700"}`}>{a.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Highlights</p>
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
                            ? "border-slate-950 bg-slate-50 font-semibold text-slate-950 shadow-sm"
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
                <label className="group flex cursor-pointer items-start gap-3">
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

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => router.back()} className="h-11 rounded-2xl border-slate-200 px-5 text-sm font-semibold text-slate-700">
                Cancel
              </Button>
              <Button type="submit" disabled={loading || photos.length < MIN_PHOTOS} className="h-11 rounded-2xl bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>

            {submitError ? (
              <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{submitError}</p>
              </div>
            ) : null}
        </form>
      </CreateFlowShell>
    </ProtectedRoute>
  );
}
