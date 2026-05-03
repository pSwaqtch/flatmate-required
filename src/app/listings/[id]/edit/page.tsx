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
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50 py-12">
        <div className="max-w-4xl mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Edit Listing</h1>
              <p className="text-slate-500 font-medium">Update your flat details</p>
            </div>
            <Button variant="ghost" onClick={() => router.back()} className="text-slate-500 font-bold">
              Cancel
            </Button>
          </div>

          {/* Error banner */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl border border-red-100 flex items-start gap-3 font-medium text-sm">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* ── Photos ── */}
            <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b border-slate-50 p-8">
                <CardTitle className="text-xl flex items-center gap-2">
                  <div className="bg-indigo-100 p-2 rounded-xl">
                    <Camera className="h-5 w-5 text-indigo-600" />
                  </div>
                  Photos
                  <span className="ml-auto text-sm font-semibold text-slate-400">
                    {photos.length}/{MAX_PHOTOS}
                  </span>
                </CardTitle>
                <CardDescription>
                  Keep at least <strong>{MIN_PHOTOS}</strong> photos (max {MAX_PHOTOS}). Click a photo to remove it.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-8">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {/* Existing photos */}
                  {photos.map((url, i) => (
                    <div
                      key={i}
                      className="relative aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 group"
                    >
                      <Image src={url} alt={`Photo ${i + 1}`} fill className="object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        <Trash2 className="h-5 w-5 text-white" />
                      </button>
                      {i < MIN_PHOTOS && (
                        <div className="absolute bottom-1 left-1">
                          <CheckCircle2 className="h-4 w-4 text-green-400 drop-shadow" />
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Spinner slot while uploading */}
                  {uploading && (
                    <div className="aspect-square rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50 flex items-center justify-center">
                      <Loader2 className="h-6 w-6 text-blue-400 animate-spin" />
                    </div>
                  )}

                  {/* Add more slot */}
                  {photos.length < MAX_PHOTOS && !uploading && (
                    <label className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-slate-50 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer">
                      <Upload className="h-6 w-6 text-slate-400" />
                      <span className="text-xs font-bold text-slate-400">Add Photo</span>
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {photos.length < MIN_PHOTOS && (
                  <p className="mt-3 text-xs text-amber-600 font-semibold flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {MIN_PHOTOS - photos.length} more photo
                    {MIN_PHOTOS - photos.length > 1 ? "s" : ""} required
                  </p>
                )}
              </CardContent>
            </Card>

            {/* ── Listing Details ── */}
            <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b border-slate-50 p-8">
                <CardTitle className="text-xl flex items-center gap-2">
                  <div className="bg-indigo-100 p-2 rounded-xl">
                    <Sparkles className="h-5 w-5 text-indigo-600" />
                  </div>
                  Listing Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="title">Listing Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g. Spacious 2BHK flat near Nirma Campus"
                    value={formData.title}
                    onChange={(e) => handleChange("title", e.target.value)}
                    required
                    className="h-12 rounded-xl"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="locationArea">
                      Area / Society Name <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="locationArea"
                        placeholder="e.g. SG Road, Gota"
                        value={formData.locationArea}
                        onChange={(e) => handleChange("locationArea", e.target.value)}
                        required
                        className="h-12 pl-10 rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="locationLandmark">Landmark</Label>
                    <Input
                      id="locationLandmark"
                      placeholder="e.g. Behind Satyamev Royal"
                      value={formData.locationLandmark}
                      onChange={(e) => handleChange("locationLandmark", e.target.value)}
                      className="h-12 rounded-xl"
                    />
                  </div>
                </div>

                {/* Map picker */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-500" />
                    Flat Location <span className="text-red-500">*</span>
                  </Label>
                  <LocationPicker
                    value={formData.locationLink}
                    onChange={(url) => handleChange("locationLink", url)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Tell us more about the flat, house rules, or what kind of flatmate you're looking for..."
                    className="min-h-[120px] rounded-2xl resize-none p-4"
                    value={formData.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* ── Rent & Preferences ── */}
            <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b border-slate-50 p-8">
                <CardTitle className="text-xl flex items-center gap-2">
                  <div className="bg-green-100 p-2 rounded-xl">
                    <IndianRupee className="h-5 w-5 text-green-600" />
                  </div>
                  Rent &amp; Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="rentShare">
                      Rent per Person <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="rentShare"
                      type="number"
                      placeholder="e.g. 7000"
                      value={formData.rentSharePerPerson}
                      onChange={(e) => handleChange("rentSharePerPerson", e.target.value)}
                      required
                      className="h-12 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deposit">Deposit</Label>
                    <Input
                      id="deposit"
                      type="number"
                      placeholder="e.g. 15000"
                      value={formData.deposit}
                      onChange={(e) => handleChange("deposit", e.target.value)}
                      className="h-12 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="moveIn">Available From</Label>
                    <Input
                      id="moveIn"
                      type="date"
                      value={formData.moveInDate}
                      onChange={(e) => handleChange("moveInDate", e.target.value)}
                      className="h-12 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <Label className="text-sm font-bold text-slate-700">Gender Preference</Label>
                    <Select
                      value={formData.genderPreference}
                      onValueChange={(val) => handleChange("genderPreference", val)}
                    >
                      <SelectTrigger className="h-12 rounded-xl">
                        <SelectValue placeholder="Select preference" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any (Default)</SelectItem>
                        <SelectItem value="male">Male Only</SelectItem>
                        <SelectItem value="female">Female Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-6 pt-2">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="font-bold">AC Included?</Label>
                        <p className="text-xs text-slate-500">Listing will be tagged as AC</p>
                      </div>
                      <Switch
                        checked={formData.hasAc}
                        onCheckedChange={(val) => handleChange("hasAc", val)}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="font-bold">Veg Only?</Label>
                        <p className="text-xs text-slate-500">Strictly vegetarian household</p>
                      </div>
                      <Switch
                        checked={formData.vegOnly}
                        onCheckedChange={(val) => handleChange("vegOnly", val)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex items-center justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.back()}
                className="h-12 px-8 rounded-2xl font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || photos.length < MIN_PHOTOS}
                className="h-12 px-12 bg-blue-600 hover:bg-blue-700 rounded-2xl font-bold shadow-xl shadow-blue-200 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Saving…
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
