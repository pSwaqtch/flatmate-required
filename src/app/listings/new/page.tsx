"use client";

import React, { useState, useRef } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Home, Search, Info, MapPin, IndianRupee, Sparkles, CheckCircle2, Camera, Upload, Trash2, Loader2 } from "lucide-react";
import Image from "next/image";

export default function CreateListingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    type: "has_flat",
    title: "",
    description: "",
    locationArea: "",
    locationLandmark: "",
    genderPreference: "any",
    moveInDate: "",
    totalRent: "",
    rentSharePerPerson: "",
    roomType: "private",
    hasAc: false,
    furnishing: "semi_furnished",
    deposit: "",
    vegOnly: false,
    budgetMin: "",
    budgetMax: "",
    preferredAreas: "",
    imageUrl: ""
  });
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const reader = new FileReader();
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
          handleChange("imageUrl", data.url);
        }
      };
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic Validation
    if (!formData.title.trim()) return alert("Title is required");
    if (!formData.locationArea.trim()) return alert("Location is required");
    if (formData.type === "has_flat" && !formData.rentSharePerPerson && !formData.totalRent) {
      return alert("Please provide rent details");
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
          preferredAreas: formData.preferredAreas.split(",").map(a => a.trim()).filter(a => a)
        })
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/listings/${data.id}`);
      } else {
        const err = await response.json();
        alert(err.error || "Failed to create listing");
      }
    } catch (error) {
      console.error("Submission error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50 py-12">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Post a Listing</h1>
              <p className="text-slate-500 font-medium">Reach hundreds of Nirma students looking for flats</p>
            </div>
            <Button variant="ghost" onClick={() => router.back()} className="text-slate-500 font-bold">
              Cancel
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Step 1: Listing Type */}
            <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b border-slate-50 p-8">
                <CardTitle className="text-xl flex items-center gap-2">
                  <div className="bg-blue-100 p-2 rounded-xl">
                    <Info className="h-5 w-5 text-blue-600" />
                  </div>
                  What are you listing?
                </CardTitle>
                <CardDescription>Select the category that best describes your requirement</CardDescription>
              </CardHeader>
              <CardContent className="p-8">
                <RadioGroup 
                  defaultValue={formData.type} 
                  onValueChange={(val) => handleChange("type", val)}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  <Label
                    htmlFor="has_flat"
                    className={`flex flex-col items-start gap-2 p-6 rounded-2xl border-2 cursor-pointer transition-all ${
                      formData.type === "has_flat" ? "border-blue-600 bg-blue-50/50" : "border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <RadioGroupItem value="has_flat" id="has_flat" className="sr-only" />
                    <Home className={`h-6 w-6 ${formData.type === "has_flat" ? "text-blue-600" : "text-slate-400"}`} />
                    <span className="font-bold text-lg">I have a flat</span>
                    <span className="text-sm text-slate-500">I have an apartment and I'm looking for flatmates</span>
                  </Label>
                  <Label
                    htmlFor="looking_for_flat"
                    className={`flex flex-col items-start gap-2 p-6 rounded-2xl border-2 cursor-pointer transition-all ${
                      formData.type === "looking_for_flat" ? "border-blue-600 bg-blue-50/50" : "border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <RadioGroupItem value="looking_for_flat" id="looking_for_flat" className="sr-only" />
                    <Search className={`h-6 w-6 ${formData.type === "looking_for_flat" ? "text-blue-600" : "text-slate-400"}`} />
                    <span className="font-bold text-lg">I'm looking for a flat</span>
                    <span className="text-sm text-slate-500">I'm looking for an apartment or an existing group</span>
                  </Label>
                </RadioGroup>
              </CardContent>
            </Card>

            {/* Media & Photos */}
            <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b border-slate-50 p-8">
                <CardTitle className="text-xl flex items-center gap-2">
                  <div className="bg-indigo-100 p-2 rounded-xl">
                    <Camera className="h-5 w-5 text-indigo-600" />
                  </div>
                  Photos
                </CardTitle>
                <CardDescription>Upload at least one clear photo of the room or flat</CardDescription>
              </CardHeader>
              <CardContent className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div 
                    className={`relative border-2 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center gap-4 transition-all ${
                      formData.imageUrl ? "border-blue-200 bg-blue-50/20" : "border-slate-200 hover:border-blue-400 hover:bg-slate-50"
                    }`}
                  >
                    {uploading ? (
                      <div className="flex flex-col items-center gap-2 text-blue-600">
                        <Loader2 className="h-10 w-10 animate-spin" />
                        <span className="font-bold text-sm">Uploading...</span>
                      </div>
                    ) : formData.imageUrl ? (
                      <div className="relative w-full aspect-video rounded-2xl overflow-hidden">
                        <Image src={formData.imageUrl} alt="Preview" fill className="object-cover" />
                        <Button 
                          variant="destructive" 
                          size="icon" 
                          className="absolute top-2 right-2 rounded-xl shadow-lg"
                          type="button"
                          onClick={() => handleChange("imageUrl", "")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="bg-slate-100 p-4 rounded-2xl">
                          <Upload className="h-8 w-8 text-slate-400" />
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-slate-900">Click to upload photo</p>
                          <p className="text-sm text-slate-500">Max size 5MB (WebP, JPG, PNG)</p>
                        </div>
                        <Input 
                          type="file" 
                          ref={fileInputRef}
                          accept="image/*" 
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                        <Button 
                          type="button" 
                          variant="secondary" 
                          className="rounded-xl font-bold"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Select Image
                        </Button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col justify-center space-y-4">
                    <div className="flex items-start gap-3 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                      <Sparkles className="h-5 w-5 text-indigo-600 mt-1 shrink-0" />
                      <p className="text-xs text-indigo-900 font-medium leading-relaxed">
                        Tip: Good photos increase response rates by up to 300%. Make sure the room is well-lit!
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Step 2: Basic Info */}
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
                    <Label htmlFor="locationArea">Area / Society Name</Label>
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

            {/* Step 3: Specifics (Conditional) */}
            <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b border-slate-50 p-8">
                <CardTitle className="text-xl flex items-center gap-2">
                  <div className="bg-green-100 p-2 rounded-xl">
                    <IndianRupee className="h-5 w-5 text-green-600" />
                  </div>
                  Rent & Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                {formData.type === "has_flat" ? (
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="rentShare">Rent per Person</Label>
                      <Input 
                        id="rentShare" 
                        type="number" 
                        placeholder="e.g. 7000" 
                        value={formData.rentSharePerPerson}
                        onChange={(e) => handleChange("rentSharePerPerson", e.target.value)}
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
                ) : (
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="budgetMin">Min Budget</Label>
                      <Input id="budgetMin" type="number" placeholder="e.g. 5000" value={formData.budgetMin} onChange={(e) => handleChange("budgetMin", e.target.value)} className="h-12 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="budgetMax">Max Budget</Label>
                      <Input id="budgetMax" type="number" placeholder="e.g. 10000" value={formData.budgetMax} onChange={(e) => handleChange("budgetMax", e.target.value)} className="h-12 rounded-xl" />
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <Label className="text-sm font-bold text-slate-700">Gender Preference</Label>
                    <Select defaultValue={formData.genderPreference} onValueChange={(val) => handleChange("genderPreference", val)}>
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
                      <Switch checked={formData.hasAc} onCheckedChange={(val) => handleChange("hasAc", val)} />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="font-bold">Veg Only?</Label>
                        <p className="text-xs text-slate-500">Strictly vegetarian household</p>
                      </div>
                      <Switch checked={formData.vegOnly} onCheckedChange={(val) => handleChange("vegOnly", val)} />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-4 pt-4">
              <Button type="button" variant="ghost" onClick={() => router.back()} className="h-12 px-8 rounded-2xl font-bold">
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="h-12 px-12 bg-blue-600 hover:bg-blue-700 rounded-2xl font-bold shadow-xl shadow-blue-200">
                {loading ? "Posting..." : "Post Listing Now"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
