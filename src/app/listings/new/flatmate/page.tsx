"use client";

import React, { useState, useEffect } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioCapsules } from "@/components/radio-capsules";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Save, Loader2, Eye, EyeOff, Phone, Mail, Sofa } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { CreateFlowShell } from "@/components/create-flow-shell";
import { POST_ACCENT } from "@/lib/accent";

const AMENITIES = [
  { key: "wifi",         label: "WiFi",           emoji: "📶" },
  { key: "ac",           label: "AC",              emoji: "❄️" },
  { key: "fridge",       label: "Fridge",          emoji: "🧊" },
  { key: "tv",           label: "TV",              emoji: "📺" },
  { key: "washing",      label: "Washing Machine", emoji: "🫧" },
  { key: "kitchen",      label: "Kitchen",         emoji: "🍳" },
  { key: "power_backup", label: "Power Backup",    emoji: "🔋" },
  { key: "parking",      label: "Parking",         emoji: "🅿️" },
  { key: "cook",         label: "Cook",            emoji: "👨‍🍳" },
  { key: "geyser",       label: "Geyser",          emoji: "🚿" },
  { key: "gym",          label: "Gym",             emoji: "🏋️" },
  { key: "cctv",         label: "CCTV",            emoji: "📷" },
];

const HIGHLIGHTS = [
  "Veg only",
  "Attached washroom", "Attached balcony", "Gated society", "Newly built",
  "Separate washrooms", "Market nearby", "Public transport nearby", "Park nearby",
  "No restriction on timing", "House keeping", "Girls only building", "Close to Nirma",
];

interface FlatmateForm {
  is_visible: boolean;
  budget_min: string;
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
  budget_min: "",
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

export default function NewFlatmatePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<FlatmateForm>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch("/api/profile/flatmate", {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data) {
            setForm({
              is_visible: Boolean(data.is_visible ?? true),
              budget_min: String(data.budget_min ?? ""),
              budget_max: String(data.budget_max ?? ""),
              preferred_areas: (data.preferred_areas || []).join(", "),
              gender_preference: String(data.gender_preference ?? "any"),
              move_in_date: data.move_in_date ? data.move_in_date.split("T")[0] : "",
              room_type: String(data.room_type ?? "shared"),
              about: String(data.about ?? ""),
              share_phone: data.share_phone !== false,
              amenities: Array.isArray(data.amenities) ? data.amenities : [],
              highlights: Array.isArray(data.highlights) ? data.highlights : [],
            });
          }
        }
      } catch {}
      finally { setLoading(false); }
    })();
  }, [user]);

  const set = <K extends keyof FlatmateForm>(key: K, value: FlatmateForm[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const idToken = await user?.getIdToken();
      const payload = {
        is_visible: form.is_visible,
        budget_min: form.budget_min ? Number(form.budget_min) : null,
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
      const res = await fetch("/api/profile/flatmate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success("Profile published — flat owners can now find you!");
        router.push("/browse?mode=flatmates");
      } else {
        const err = await res.json();
        toast.error(err.message || "Failed to save");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className={`h-6 w-6 animate-spin ${POST_ACCENT.text}`} />
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <CreateFlowShell
        eyebrow="Post a seeker profile"
        title="Seeker profile"
        subtitle="Enter your preferences and publish."
        backHref="/post"
        backLabel="Back"
        steps={["Budget", "Areas", "Contact"]}
      >
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950">I&apos;m looking for a flat</h1>
              <p className="mt-0.5 text-sm text-slate-500">Share your budget, areas, and move-in timing.</p>
            </div>
            <button
              onClick={() => router.back()}
              className={`flex items-center gap-1.5 text-sm text-slate-500 transition-colors ${POST_ACCENT.textHover}`}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Visibility toggle */}
            <Card className="rounded-xl border-border shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {form.is_visible
                      ? <Eye className={`h-4 w-4 ${POST_ACCENT.text}`} />
                      : <EyeOff className="h-4 w-4 text-muted-foreground" />}
                    <div>
                      <p className="font-semibold text-foreground text-sm">
                        {form.is_visible ? "Visible to flat owners" : "Hidden"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {form.is_visible
                          ? "Your profile appears in the FlatMates tab"
                          : "Turn on to let flat owners find you"}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={form.is_visible}
                    onCheckedChange={val => set("is_visible", val)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Budget */}
            <Card className="rounded-xl border-border shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Budget</CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Min (₹/mo)</Label>
                    <Input
                      type="number"
                      placeholder="e.g. 4000"
                      value={form.budget_min}
                      onChange={e => set("budget_min", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Max (₹/mo)</Label>
                    <Input
                      type="number"
                      placeholder="e.g. 8000"
                      value={form.budget_max}
                      onChange={e => set("budget_max", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Preferences */}
            <Card className="rounded-xl border-border shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Preferences</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Preferred Areas <span className="normal-case font-normal">(comma-separated)</span></Label>
                  <Input
                    placeholder="e.g. Gota, Chandkheda, SG Road"
                    value={form.preferred_areas}
                    onChange={e => set("preferred_areas", e.target.value)}
                    className="h-10 rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Move In By</Label>
                  <Input
                    type="date"
                    value={form.move_in_date}
                    onChange={e => set("move_in_date", e.target.value)}
                    className="h-10 rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Room Type</Label>
                  <RadioCapsules
                    value={form.room_type}
                    onChange={val => set("room_type", val)}
                    options={[
                      { value: "private", label: "Private Room" },
                      { value: "shared", label: "Shared Room" },
                      { value: "any", label: "Either" },
                    ]}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Flatmate Gender Preference</Label>
                  <RadioCapsules
                    value={form.gender_preference}
                    onChange={val => set("gender_preference", val)}
                    options={[
                      { value: "any", label: "Any" },
                      { value: "male", label: "Boys only", emoji: "👦" },
                      { value: "female", label: "Girls only", emoji: "👧" },
                    ]}
                  />
                </div>

              </CardContent>
            </Card>

            {/* About */}
            <Card className="rounded-xl border-border shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">About You</CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <Textarea
                  placeholder="Tell flat owners about yourself — your routine, what you're looking for, etc."
                  className="min-h-[100px] rounded-xl resize-none p-3"
                  value={form.about}
                  onChange={e => set("about", e.target.value)}
                />
              </CardContent>
            </Card>

            {/* Amenities & Highlights */}
            <Card className="rounded-xl border-border shadow-sm overflow-hidden">
              <CardHeader className="px-5 pt-5 pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Sofa className={`h-4 w-4 ${POST_ACCENT.text}`} />
                  Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-5">
                {/* Amenities */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Amenities</p>
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                    {AMENITIES.map((a) => {
                      const selected = form.amenities.includes(a.key);
                      return (
                        <button
                          key={a.key}
                          type="button"
                          onClick={() => set("amenities", selected
                            ? form.amenities.filter((x: string) => x !== a.key)
                            : [...form.amenities, a.key]
                          )}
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

                {/* Highlights */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">Highlights</p>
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

            {/* Contact visibility */}
            <Card className="rounded-xl border-border shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Contact</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start gap-3 text-sm text-foreground">
                  <Mail className={`h-4 w-4 mt-0.5 shrink-0 ${POST_ACCENT.text}`} />
                  <div>
                    <p className="font-medium">Nirma email is always shared</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Flat owners can reach you via your @nirmauni.ac.in address by default.</p>
                  </div>
                </div>
                <label className="flex items-start gap-3 cursor-pointer group">
                  <Checkbox
                    id="share_phone"
                    checked={form.share_phone}
                    onCheckedChange={val => set("share_phone", val === true)}
                    className="mt-0.5"
                  />
                  <div>
                      <p className={`flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors group-hover:${POST_ACCENT.text}`}>
                      <Phone className="h-3.5 w-3.5" />
                      Also share my phone number
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">Flat owners who are logged in can reveal your number to call or WhatsApp you directly.</p>
                  </div>
                </label>
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-3 pb-8">
              <button
                type="button"
                onClick={() => router.back()}
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-4 py-2"
              >
                Cancel
              </button>
              <Button
                type="submit"
                disabled={saving}
                className={`h-10 px-8 rounded-xl font-semibold shadow-sm ${POST_ACCENT.bg} ${POST_ACCENT.hoverBg}`}
              >
                {saving
                  ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving…</>
                  : <><Save className="h-4 w-4 mr-2" />Publish Profile</>}
              </Button>
            </div>
          </form>
      </CreateFlowShell>
    </ProtectedRoute>
  );
}
