"use client";

import React, { useState, useRef, useEffect } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MapPin, IndianRupee, Sparkles, Camera, Upload, Trash2, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import { LocationPicker } from "@/components/location-picker";

const MIN_PHOTOS = 2;
const MAX_PHOTOS = 5;

export default function EditListingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const listingId = params.id as string;

  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    locationArea: "",
    locationLandmark: "",
    locationLink: "",
    genderPreference: "any",
    moveInDate: "",
    rentSharePerPerson: "",
    roomType: "private",
    hasAc: false,
    furnishing: "semi_furnished",
    deposit: "",
    vegOnly: false,
  });

  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch existing listing data
  useEffect(() => {
    if (!user || !listingId) return;

    (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch(`/api/listings/${listingId}`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) { router.push("/dashboard"); return; }
        const d = await res.json();

        setFormData({
          title: d.title || "",
          description: d.description || "",
          locationArea: d.location_area || "",
          locationLandmark: d.location_landmark || "",
          locationLink: d.location_link || "",
          genderPreference: d.gender_preference || "any",
          moveInDate: d.move_in_date ? d.move_in_date.split("T")[0] : "",
          rentSharePerPerson: d.rent_share_per_person || "",
          roomType: d.room_type || "private",
          hasAc: d.has_ac || false,
          furnishing: d.furnishing || "semi_furnished",
          deposit: d.deposit || "",
          vegOnly: d.veg_only || false,
        });

        setPhotos(Array.isArray(d.photos) ? d.photos : []);
      } catch (err) {
        console.error("Error fetching listing:", err);
      } finally {
        setInitialLoading(false);
      }
    })();
  }, [user, listingId, router]);

  const handleChange = (field: string, value: any) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  // Upload one or more images sequentially
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const slots = MAX_PHOTOS - photos.length;
    const toUpload = files.slice(0, slots);

    setUploading(true);
    for (const file of toUpload) {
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
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({ image: reader.result }),
            });
            const data = await res.json();
            if (data.url) setPhotos((prev) => [...prev, data.url]);
            resolve();
          };
        });
      } catch (err) {
        console.error("Upload error:", err);
      }
    }
    setUploading(false);
    e.target.value = "";
  };

  const removePhoto = (index: number) =>
    setPhotos((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.title.trim()) return setError("Title is required.");
    if (!formData.locationArea.trim()) return setError("Area / Society Name is required.");
    if (!formData.locationLink.trim()) return setError("Please pick a location on the map.");
    if (!formData.rentSharePerPerson) return setError("Rent per person is required.");
    if (photos.length < MIN_PHOTOS)
      return setError(`Please keep at least ${MIN_PHOTOS} photos.`);

    setLoading(true);
    try {
      const idToken = await user?.getIdToken();
      const payload = {
        title: formData.title,
        description: formData.description,
        location_area: formData.locationArea,
        location_landmark: formData.locationLandmark,
        location_link: formData.locationLink,
        gender_preference: formData.genderPreference,
        move_in_date: formData.moveInDate || null,
        rent_share_per_person: formData.rentSharePerPerson,
        room_type: formData.roomType,
        has_ac: formData.hasAc,
        furnishing: formData.furnishing,
        deposit: formData.deposit || null,
        veg_only: formData.vegOnly,
        photos,
      };

      const res = await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        router.push(`/listings/${listingId}`);
      } else {
        const err = await res.json();
        setError(err.message || err.error || "Failed to save changes.");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <ProtectedRoute>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background py-10">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Edit Listing</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Update your flat details</p>
            </div>
            <Button variant="ghost" onClick={() => router.back()} className="text-muted-foreground font-medium rounded-xl">
              Cancel
            </Button>
          </div>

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
                    <Camera className="h-4 w-4 text-primary" />
                    Photos
                  </CardTitle>
                  <span className="text-sm text-muted-foreground">{photos.length}/{MAX_PHOTOS}</span>
                </div>
                <CardDescription className="text-sm">Keep at least {MIN_PHOTOS} photos (max {MAX_PHOTOS}).</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                {photos.length < MAX_PHOTOS && !uploading && (
                  <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-border rounded-xl hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer mb-4 gap-2">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground font-medium">Drag photos here or click to upload</span>
                    <input type="file" ref={fileInputRef} accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                  </label>
                )}
                {uploading && (
                  <div className="flex items-center justify-center w-full h-28 border-2 border-dashed border-primary/30 rounded-xl bg-primary/5 mb-4 gap-2">
                    <Loader2 className="h-5 w-5 text-primary animate-spin" />
                    <span className="text-sm text-primary font-medium">Uploading…</span>
                  </div>
                )}
                {photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {photos.map((url, i) => (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-border group">
                        <Image src={url} alt={`Photo ${i + 1}`} fill className="object-cover" />
                        <button type="button" onClick={() => removePhoto(i)} className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl">
                          <Trash2 className="h-4 w-4 text-white" />
                        </button>
                        {i < MIN_PHOTOS && <div className="absolute bottom-1 left-1"><CheckCircle2 className="h-3.5 w-3.5 text-green-400 drop-shadow" /></div>}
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
                  <Sparkles className="h-4 w-4 text-primary" />
                  Listing Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Listing Title <span className="text-red-500">*</span></Label>
                  <Input placeholder="e.g. Spacious 2BHK flat near Nirma Campus" value={formData.title} onChange={(e) => handleChange("title", e.target.value)} required className="h-10 rounded-xl" />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Area / Society Name <span className="text-red-500">*</span></Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="e.g. SG Road, Gota" value={formData.locationArea} onChange={(e) => handleChange("locationArea", e.target.value)} required className="h-10 pl-9 rounded-xl" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Landmark</Label>
                    <Input placeholder="e.g. Behind Satyamev Royal" value={formData.locationLandmark} onChange={(e) => handleChange("locationLandmark", e.target.value)} className="h-10 rounded-xl" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Flat Location <span className="text-red-500">*</span></Label>
                  <LocationPicker value={formData.locationLink} onChange={(url) => handleChange("locationLink", url)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Description</Label>
                  <Textarea placeholder="Tell us more about the flat, house rules, or what kind of flatmate you're looking for..." className="min-h-[100px] rounded-xl resize-none p-3" value={formData.description} onChange={(e) => handleChange("description", e.target.value)} />
                </div>
              </CardContent>
            </Card>

            {/* Rent & Preferences */}
            <Card className="rounded-xl border-border shadow-sm overflow-hidden">
              <CardHeader className="px-6 pt-6 pb-4 border-b border-border">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-primary" />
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
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Gender Preference</Label>
                    <Select value={formData.genderPreference} onValueChange={(val) => handleChange("genderPreference", val)}>
                      <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any</SelectItem>
                        <SelectItem value="male">Male Only</SelectItem>
                        <SelectItem value="female">Female Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Room Type</Label>
                    <Select value={formData.roomType} onValueChange={(val) => handleChange("roomType", val)}>
                      <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="private">Private Room</SelectItem>
                        <SelectItem value="shared">Shared Room</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Furnishing</Label>
                    <Select value={formData.furnishing} onValueChange={(val) => handleChange("furnishing", val)}>
                      <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unfurnished">Unfurnished</SelectItem>
                        <SelectItem value="semi_furnished">Semi-Furnished</SelectItem>
                        <SelectItem value="furnished">Fully Furnished</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between p-3.5 bg-muted rounded-xl border border-border">
                    <div>
                      <Label className="font-medium text-sm cursor-pointer">AC Included?</Label>
                      <p className="text-xs text-muted-foreground">Listing will be tagged as AC</p>
                    </div>
                    <Switch checked={formData.hasAc} onCheckedChange={(val) => handleChange("hasAc", val)} />
                  </div>
                  <div className="flex items-center justify-between p-3.5 bg-muted rounded-xl border border-border">
                    <div>
                      <Label className="font-medium text-sm cursor-pointer">Veg Only?</Label>
                      <p className="text-xs text-muted-foreground">Strictly vegetarian household</p>
                    </div>
                    <Switch checked={formData.vegOnly} onCheckedChange={(val) => handleChange("vegOnly", val)} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-3 pb-8">
              <Button type="button" variant="ghost" onClick={() => router.back()} className="h-10 px-6 rounded-xl font-medium text-muted-foreground">
                Cancel
              </Button>
              <Button type="submit" disabled={loading || photos.length < MIN_PHOTOS} className="h-10 px-10 bg-primary hover:bg-primary/90 rounded-xl font-semibold shadow-sm disabled:opacity-60">
                {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving…</> : "Save Changes"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
