"use client";

import React, { Suspense, useState, useEffect } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioCapsules } from "@/components/radio-capsules";
import { Save, Loader2, Eye, EyeOff, Phone, Mail, Sofa, Users, BedDouble, Wifi, Snowflake, Refrigerator, Tv2, Waves, UtensilsCrossed, BatteryCharging, CarFront, ChefHat, Flame, Dumbbell, ShieldCheck, Sparkles } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { CreateFlowShell } from "@/components/create-flow-shell";
import { FloatingErrorBanner } from "@/components/floating-error-banner";
import { POST_ACCENT } from "@/lib/accent";
import { getSupportedUniversityName } from "@/constants";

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
  "Attached washroom", "Attached balcony", "Gated society", "Newly built",
  "Separate washrooms", "Market nearby", "Public transport nearby", "Park nearby",
  "No restriction on timing", "House keeping", "Girls only building", "Close to campus",
];

interface FlatmateForm {
  is_visible: boolean;
  budget_max: string;
  preferred_areas: string;
  gender_preference: string;
  move_in_date: string;
  room_type: string;
  about: string;
  share_phone: boolean;
  amenities: string[];
  highlights: string[];
}

const DEFAULT_FORM: FlatmateForm = {
  is_visible: true,
  budget_max: "",
  preferred_areas: "",
  gender_preference: "any",
  move_in_date: "",
  room_type: "shared",
  about: "",
  share_phone: true,
  amenities: [],
  highlights: [],
};

type FlatmateProfileResponse = {
  is_visible?: boolean | null;
  budget_max?: number | string | null;
  preferred_areas?: string[] | null;
  gender_preference?: string | null;
  move_in_date?: string | null;
  room_type?: string | null;
  about?: string | null;
  share_phone?: boolean | null;
  amenities?: string[] | null;
  highlights?: string[] | null;
};

const PROFILE_CACHE_KEY = "flatmate_profile_form";

function profileToForm(data: FlatmateProfileResponse): FlatmateForm {
  return {
    is_visible: Boolean(data.is_visible ?? true),
    budget_max: String(data.budget_max ?? ""),
    preferred_areas: (data.preferred_areas || []).join(", "),
    gender_preference: String(data.gender_preference ?? "any"),
    move_in_date: data.move_in_date ? data.move_in_date.split("T")[0] : "",
    room_type: String(data.room_type ?? "shared"),
    about: String(data.about ?? ""),
    share_phone: data.share_phone !== false,
    amenities: Array.isArray(data.amenities) ? data.amenities : [],
    highlights: Array.isArray(data.highlights) ? data.highlights : [],
  };
}

function getInitialForm() {
  if (typeof window === "undefined") return DEFAULT_FORM;
  try {
    const cached = sessionStorage.getItem(PROFILE_CACHE_KEY);
    if (cached) return { ...DEFAULT_FORM, ...JSON.parse(cached) };
  } catch {}
  return DEFAULT_FORM;
}

function FlatmateProfileFormPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const adminProfileId = searchParams.get("profileId");
  const isAdminEdit = Boolean(adminProfileId);
  const [form, setForm] = useState<FlatmateForm>(getInitialForm);
  const [restoring, setRestoring] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const university = getSupportedUniversityName(user?.email);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setRestoring(true);
      try {
        const idToken = await user.getIdToken();
        const endpoint = adminProfileId ? `/api/admin/flatmates/${adminProfileId}` : "/api/profile/flatmate";
        const res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as FlatmateProfileResponse | null;
          if (data) {
            const nextForm = profileToForm(data);
            if (!adminProfileId) {
              try { sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(nextForm)); } catch {}
            }
            if (!cancelled) setForm(nextForm);
          }
        }
      } catch {}
      finally {
        if (!cancelled) setRestoring(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [adminProfileId, user]);

  const set = <K extends keyof FlatmateForm>(key: K, value: FlatmateForm[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const idToken = await user?.getIdToken();
      const payload = {
        is_visible: form.is_visible,
        budget_max: form.budget_max ? Number(form.budget_max) : null,
        preferred_areas: form.preferred_areas.split(",").map(s => s.trim()).filter(Boolean),
        gender_preference: form.gender_preference,
        move_in_date: form.move_in_date || null,
        room_type: form.room_type || null,
        has_ac: form.amenities.includes("ac"),
        veg_only: form.highlights.includes("Veg only"),
        about: form.about,
        share_phone: form.share_phone,
        amenities: form.amenities,
        highlights: form.highlights,
      };
      const endpoint = adminProfileId ? `/api/admin/flatmates/${adminProfileId}` : "/api/profile/flatmate";
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (!adminProfileId) {
          try { sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(form)); } catch {}
        }
        toast.success(isAdminEdit ? "Profile updated." : "Profile published — flat owners can now find you!");
        router.push(adminProfileId ? `/flatmates/${adminProfileId}` : "/browse?mode=flatmates");
      } else {
        const err = await res.json();
        setError(err.message || "Failed to save");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute>
      {error ? <FloatingErrorBanner message={error} /> : null}

      <CreateFlowShell
        eyebrow={isAdminEdit ? "Admin edit" : "Post a seeker profile"}
        title={isAdminEdit ? "Edit seeker profile" : "Seeker profile"}
        backHref={adminProfileId ? `/flatmates/${adminProfileId}` : "/post"}
        backLabel="Back"
      >
        {restoring && (
          <div className="mb-5 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            <Loader2 className={`h-4 w-4 animate-spin ${POST_ACCENT.text}`} />
            Restoring your saved profile...
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-10">
          <section className="space-y-4 border-b border-slate-200 pb-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                {form.is_visible
                  ? <Eye className={`h-4 w-4 ${POST_ACCENT.text}`} />
                  : <EyeOff className="h-4 w-4 text-slate-400" />}
                Visibility
              </h2>
              <Switch
                checked={form.is_visible}
                onCheckedChange={(val) => set("is_visible", val)}
              />
            </div>
            <p className="text-sm text-slate-600">
              {form.is_visible ? "Visible to flat owners" : "Hidden from browse results"}
            </p>
          </section>

          <section className="space-y-3 border-b border-slate-200 pb-8">
            <h2 className="text-sm font-semibold text-slate-950">University</h2>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Auto-detected from your email</p>
              <p className="mt-1 text-sm font-medium text-slate-950">{university || "Not detected"}</p>
            </div>
          </section>

          <section className="space-y-5 border-b border-slate-200 pb-8">
            <h2 className="text-sm font-semibold text-slate-950">Budget</h2>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Max per month</Label>
              <Input
                type="number"
                placeholder="8000"
                value={form.budget_max}
                onChange={e => set("budget_max", e.target.value)}
                className="h-11 rounded-2xl border-slate-200 bg-white"
              />
            </div>
          </section>

          <section className="space-y-5 border-b border-slate-200 pb-8">
            <h2 className="text-sm font-semibold text-slate-950">Preferences</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Preferred areas</Label>
                <Input
                  placeholder="Gota, Chandkheda, SG Road"
                  value={form.preferred_areas}
                  onChange={e => set("preferred_areas", e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Move in by</Label>
                <Input
                  type="date"
                  value={form.move_in_date}
                  onChange={e => set("move_in_date", e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Room type</Label>
                <RadioCapsules
                  value={form.room_type}
                  onChange={val => set("room_type", val)}
                  options={[
                    { value: "private", label: "Private room", icon: BedDouble },
                    { value: "shared", label: "Shared room", icon: BedDouble },
                    { value: "any", label: "Either", icon: BedDouble },
                  ]}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Flatmate gender preference</Label>
                <RadioCapsules
                  value={form.gender_preference}
                  onChange={val => set("gender_preference", val)}
                  options={[
                    { value: "any", label: "Any", icon: Users },
                    { value: "male", label: "Boys only", icon: Users },
                    { value: "female", label: "Girls only", icon: Users },
                  ]}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-b border-slate-200 pb-8">
            <h2 className="text-sm font-semibold text-slate-950">About</h2>
            <Textarea
              placeholder="Short note about your routine and what you need"
              className="min-h-[120px] resize-none rounded-2xl border-slate-200 bg-white p-4"
              value={form.about}
              onChange={e => set("about", e.target.value)}
            />
          </section>

          <section className="space-y-5 border-b border-slate-200 pb-8">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Sofa className={`h-4 w-4 ${POST_ACCENT.text}`} />
              Amenities & highlights
            </h2>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Amenities</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {AMENITIES.map((a) => {
                  const selected = form.amenities.includes(a.key);
                  const Icon = AMENITY_ICON[a.key] ?? Sparkles;
                  return (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => set("amenities", selected
                        ? form.amenities.filter((x: string) => x !== a.key)
                        : [...form.amenities, a.key]
                      )}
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
                  const selected = form.highlights.includes(h);
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => set("highlights", selected
                        ? form.highlights.filter((x: string) => x !== h)
                        : [...form.highlights, h]
                      )}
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
                <p className="font-medium">Verified email is always shared</p>
              </div>
              <label className="flex items-start gap-3 cursor-pointer group">
                <Checkbox
                  id="share_phone"
                  checked={form.share_phone}
                  onCheckedChange={(val) => set("share_phone", val === true)}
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
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-2xl px-4 py-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-950"
            >
              Cancel
            </button>
            <Button
              type="submit"
              disabled={saving}
              className={`h-11 rounded-2xl px-8 font-semibold shadow-sm ${POST_ACCENT.bg} ${POST_ACCENT.hoverBg}`}
            >
              {saving
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving…</>
                : <><Save className="mr-2 h-4 w-4" />{isAdminEdit ? "Save changes" : "Publish profile"}</>}
            </Button>
          </div>
        </form>
      </CreateFlowShell>
    </ProtectedRoute>
  );
}

export default function NewFlatmatePage() {
  return (
    <Suspense
      fallback={
        <ProtectedRoute>
          <CreateFlowShell eyebrow="Post a seeker profile" title="Seeker profile" backHref="/post" backLabel="Back">
            <div className="flex min-h-40 items-center justify-center">
              <Loader2 className={`h-5 w-5 animate-spin ${POST_ACCENT.text}`} />
            </div>
          </CreateFlowShell>
        </ProtectedRoute>
      }
    >
      <FlatmateProfileFormPage />
    </Suspense>
  );
}
